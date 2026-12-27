import { NextRequest, NextResponse } from "next/server";
import { failure, hash, transaction } from "@/server/db";
import { auth, sessionCookie } from "@/server/auth";
import { matters } from "@/server/matters";
async function dispatch(req: NextRequest, path: string[]) {
  const [resource, action] = path;
  if (path.length > 2) return failure(404, "missing");
  if (
    req.method !== "GET" &&
    (!process.env.VAKIL_ORIGIN ||
      req.headers.get("origin") !== process.env.VAKIL_ORIGIN)
  )
    return failure(403, "forbidden");
  if (resource === "auth") {
    if (action === "start" && req.method === "POST") return auth(req, true);
    if (action === "callback" && req.method === "GET") return auth(req, false);
    return failure(404, "missing");
  }
  const token = req.cookies.get(sessionCookie)?.value;
  const binding = req.headers.get("x-session-binding");
  if (!token || (binding !== null && binding !== hash("tab:" + token)))
    return failure(401, "unauthenticated");
  return transaction(async (db) => {
    const digest = hash(token);
    if (resource === "session" && !action && req.method === "DELETE") {
      await db.query("select vakil.sign_out($1)", [digest]);
      const result = new NextResponse(null, { status: 204 });
      result.cookies.set(sessionCookie, "", {
        httpOnly: true,
        secure: true,
        sameSite: "lax",
        path: "/",
        maxAge: 0,
      });
      return result;
    }
    const { rows } = await db.query("select * from vakil.identify($1)", [
      digest,
    ]);
    if (!rows.length) return failure(401, "unauthenticated");
    if (resource === "session" && !action && req.method === "GET")
      return NextResponse.json(rows[0]);
    if (resource !== "matters") return failure(404, "missing");
    await db.query(
      "select set_config('vakil.firm',$1,true),set_config('vakil.member',$2,true)",
      [rows[0].firmId, rows[0].userId],
    );
    return matters(db, req, action);
  });
}
async function handle(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  let response: Response;
  try {
    response = await dispatch(req, (await ctx.params).path);
  } catch (error) {
    response =
      (error as { code?: string }).code === "23505"
        ? failure(409, "conflict")
        : failure(503, "server");
  }
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
export { handle as GET, handle as POST, handle as DELETE, handle as PATCH };
