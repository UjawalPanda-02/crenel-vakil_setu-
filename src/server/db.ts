import { Pool, type PoolClient } from "pg";
import { createHash, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";

export const hash = (s: string) => createHash("sha256").update(s).digest("hex");
export const failure = (status: number, code: string) =>
  NextResponse.json({ code, requestId: randomUUID() }, { status });
export function configured() {
  return Boolean(
    process.env.DATABASE_URL &&
    process.env.VAKIL_ORIGIN &&
    /^https:\/\//.test(process.env.VAKIL_ORIGIN) &&
    process.env.OIDC_ISSUER &&
    process.env.OIDC_CLIENT_ID &&
    process.env.OIDC_CLIENT_SECRET,
  );
}
let pool: Pool | undefined;
export async function transaction(run: (db: PoolClient) => Promise<Response>) {
  if (!configured()) return failure(503, "server");
  pool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 8,
    connectionTimeoutMillis: 4000,
    statement_timeout: 5000,
  });
  const db = await pool.connect();
  try {
    await db.query("begin");
    // A database owner or BYPASSRLS login must never serve private requests.
    const check = await db.query(
      "select row_security_active('vakil.matters') and row_security_active('vakil.grants') as safe",
    );
    if (!check.rows[0].safe) throw new Error("Row security required");
    const response = await run(db);
    await db.query(
      response.ok || response.status === 303 ? "commit" : "rollback",
    );
    return response;
  } catch (error) {
    await db.query("rollback");
    throw error;
  } finally {
    db.release();
  }
}
