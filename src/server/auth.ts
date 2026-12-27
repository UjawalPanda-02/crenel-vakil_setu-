import * as oidc from "openid-client";
import { NextRequest, NextResponse } from "next/server";
import { configured, failure, hash, transaction } from "./db";
export const sessionCookie = "__Host-vakil";
const challenge = "__Host-vakil-flow";
const opts = {
  secure: true,
  httpOnly: true,
  sameSite: "lax",
  path: "/",
} as const;
export async function auth(req: NextRequest, start: boolean) {
  if (!configured()) return failure(503, "server");
  const origin = process.env.VAKIL_ORIGIN!;
  const issuer = new URL(process.env.OIDC_ISSUER!);
  const callback = origin + "/api/v1/auth/callback";
  const denied = () => NextResponse.redirect(origin + "/sign-in?failed=1", 303);
  if (!start && !req.cookies.has(challenge)) return denied();
  const config = await oidc.discovery(
    issuer,
    process.env.OIDC_CLIENT_ID!,
    process.env.OIDC_CLIENT_SECRET!,
  );
  oidc.enableNonRepudiationChecks(config);
  if (start) {
    const verifier = oidc.randomPKCECodeVerifier();
    const state = oidc.randomState();
    const nonce = oidc.randomNonce();
    const url = oidc.buildAuthorizationUrl(config, {
      redirect_uri: callback,
      scope: "openid",
      state,
      nonce,
      code_challenge: await oidc.calculatePKCECodeChallenge(verifier),
      code_challenge_method: "S256",
      max_age: "300",
    });
    const result = NextResponse.redirect(url, 303);
    result.cookies.set(challenge, JSON.stringify({ verifier, state, nonce }), {
      ...opts,
      maxAge: 300,
    });
    return result;
  }
  try {
    const { verifier, state, nonce } = JSON.parse(
      req.cookies.get(challenge)!.value,
    );
    if (
      ![verifier, state, nonce].every(
        (x) => typeof x === "string" && x.length >= 32,
      )
    )
      return denied();
    const tokens = await oidc.authorizationCodeGrant(
      config,
      new URL(callback + req.nextUrl.search),
      {
        pkceCodeVerifier: verifier,
        expectedState: state,
        expectedNonce: nonce,
        idTokenExpected: true,
        maxAge: 300,
      },
    );
    const claims = tokens.claims();
    if (
      !claims?.sub ||
      !Array.isArray(claims.amr) ||
      !claims.amr.includes("mfa")
    )
      return denied();
    const token = oidc.randomState();
    return await transaction(async (db) => {
      const login = await db.query("select vakil.sign_in($1,$2,$3) ok", [
        claims.iss,
        claims.sub,
        hash(token),
      ]);
      if (!login.rows[0].ok) return denied();
      const old = req.cookies.get(sessionCookie)?.value;
      if (old) await db.query("select vakil.sign_out($1)", [hash(old)]);
      const result = NextResponse.redirect(origin + "/firm", 303);
      result.cookies.set(challenge, "", { ...opts, maxAge: 0 });
      result.cookies.set(sessionCookie, token, { ...opts, maxAge: 14400 });
      return result;
    });
  } catch {
    return denied();
  }
}
