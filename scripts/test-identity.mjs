// TLS endpoints bound to loopback for the disposable integration test only.
import https from "node:https";
import http from "node:http";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { generateKeyPairSync, sign, createHash, randomUUID } from "node:crypto";
import { once } from "node:events";

export async function identityFixture() {
  const dir = await mkdtemp(".test-tls-");
  const ca = dir + "/cert.pem";
  execFileSync(
    "openssl",
    [
      "req",
      "-x509",
      "-newkey",
      "rsa:2048",
      "-nodes",
      "-days",
      "1",
      "-subj",
      "/CN=localhost",
      "-addext",
      "subjectAltName=DNS:localhost,IP:127.0.0.1",
      "-keyout",
      dir + "/key.pem",
      "-out",
      ca,
    ],
    { stdio: "ignore" },
  );
  const tls = {
    cert: await readFile(ca),
    key: await readFile(dir + "/key.pem"),
  };
  const { publicKey, privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
  });
  const issuer = "https://127.0.0.1:3161";
  const origin = "https://127.0.0.1:3160";
  const account = { subject: randomUUID(), mfa: false };
  const codes = new Map();
  const encode = (data) =>
    Buffer.from(JSON.stringify(data)).toString("base64url");
  const provider = https.createServer(tls, async (req, res) => {
    const url = new URL(req.url, issuer);
    const send = (data) => {
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(data));
    };
    if (url.pathname === "/.well-known/openid-configuration")
      return send({
        issuer,
        authorization_endpoint: issuer + "/authorize",
        token_endpoint: issuer + "/token",
        jwks_uri: issuer + "/keys",
        response_types_supported: ["code"],
        subject_types_supported: ["public"],
        id_token_signing_alg_values_supported: ["RS256"],
        code_challenge_methods_supported: ["S256"],
      });
    if (url.pathname === "/keys")
      return send({
        keys: [
          {
            ...publicKey.export({ format: "jwk" }),
            kid: "local",
            alg: "RS256",
          },
        ],
      });
    if (url.pathname === "/authorize") {
      const code = randomUUID();
      codes.set(code, url.searchParams);
      const cb = new URL(origin + "/api/v1/auth/callback");
      cb.searchParams.set("state", url.searchParams.get("state"));
      cb.searchParams.set("code", code);
      res.writeHead(303, { location: cb.href });
      return res.end();
    }
    if (url.pathname === "/token") {
      let raw = "";
      for await (const chunk of req) raw += chunk;
      const params = new URLSearchParams(raw);
      const code = params.get("code");
      const flow = codes.get(code);
      codes.delete(code);
      if (
        !flow ||
        flow.get("code_challenge") !==
          createHash("sha256")
            .update(params.get("code_verifier") || "")
            .digest("base64url")
      ) {
        res.statusCode = 400;
        return send({ error: "invalid_grant" });
      }
      const now = Math.floor(Date.now() / 1000);
      const payload =
        encode({ alg: "RS256", kid: "local" }) +
        "." +
        encode({
          iss: issuer,
          sub: account.subject,
          nonce: flow.get("nonce"),
          aud: "test",
          iat: now,
          auth_time: now,
          exp: now + 120,
          amr: account.mfa ? ["mfa"] : ["pwd"],
        });
      return send({
        token_type: "Bearer",
        access_token: randomUUID(),
        id_token:
          payload +
          "." +
          sign("RSA-SHA256", Buffer.from(payload), privateKey).toString(
            "base64url",
          ),
      });
    }
    res.writeHead(404);
    res.end();
  });
  const proxy = https.createServer(tls, (req, res) => {
    const upstream = http.request(
      {
        host: "127.0.0.1",
        port: 3159,
        path: req.url,
        method: req.method,
        headers: req.headers,
      },
      (r) => {
        res.writeHead(r.statusCode, r.headers);
        r.pipe(res);
      },
    );
    upstream.on("error", () => res.destroy());
    req.pipe(upstream);
  });
  for (const [service, port] of [
    [provider, 3161],
    [proxy, 3160],
  ]) {
    service.listen(port, "127.0.0.1");
    await once(service, "listening");
  }
  return {
    account,
    origin,
    issuer,
    env: {
      VAKIL_ORIGIN: origin,
      OIDC_CLIENT_ID: "test",
      OIDC_CLIENT_SECRET: randomUUID(),
      OIDC_ISSUER: issuer,
      NODE_EXTRA_CA_CERTS: ca,
    },
    async close() {
      for (const service of [provider, proxy]) {
        service.close();
        service.closeAllConnections();
      }
      await rm(dir, { recursive: true, force: true });
    },
  };
}
