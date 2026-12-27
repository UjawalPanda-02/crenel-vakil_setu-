import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hash, failure } from "./db";
const details = z.strictObject({
  name: z.string().trim().min(1).max(200),
  court: z.string().trim().max(200),
  stage: z.string().trim().max(100),
  hearing: z.union([
    z.literal(""),
    z.iso.date().refine((s) => !s.startsWith("0000")),
  ]),
  notes: z.string().trim().max(5000),
});
const filters = z.strictObject({
  q: z.string().max(200).optional(),
  filter: z.enum(["scheduled", "none"]).optional(),
  cursor: z.uuid().optional(),
});
const columns = `id,name,court,stage,notes,coalesce(to_char(hearing,'YYYY-MM-DD'),'') hearing,revision,updated_at "updatedAt",actor "actorId"`;
const invalid = () => failure(400, "validation");
const missing = () => failure(404, "missing");

export async function matters(db: PoolClient, req: NextRequest, id?: string) {
  if (id && !z.uuid().safeParse(id).success) return missing();
  if (req.method === "GET") {
    if (id) {
      const { rows } = await db.query(
        "select " + columns + " from vakil.matters where id=$1",
        [id],
      );
      return rows.length ? NextResponse.json(rows[0]) : missing();
    }
    const input = filters.safeParse(
      Object.fromEntries(req.nextUrl.searchParams),
    );
    if (!input.success) return invalid();
    const { q, filter, cursor } = input.data;
    const { rows } = await db.query(
      `select ${columns} from vakil.matters
 where ($1::uuid is null or id>$1) and strpos(lower(name||' '||court),lower($2))>0
 and ($3::text is null or ($3='scheduled' and hearing is not null) or ($3='none' and hearing is null))
 order by id limit 26`,
      [cursor, q ?? "", filter],
    );
    return NextResponse.json({
      items: rows.slice(0, 25),
      next: rows.length > 25 ? rows[24].id : null,
    });
  }
  if (req.method !== (id ? "PATCH" : "POST")) return failure(405, "validation");
  if (req.headers.get("content-type")?.split(";")[0] !== "application/json")
    return failure(415, "unsupported");
  if (Number(req.headers.get("content-length")) > 65536)
    return failure(413, "too_large");
  const reader = req.body?.getReader();
  if (!reader) return invalid();
  const chunks: Buffer[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 65536) {
      await reader.cancel();
      return failure(413, "too_large");
    }
    chunks.push(Buffer.from(value));
  }
  let input: unknown;
  try {
    input = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return invalid();
  }
  if (!input || JSON.stringify(input).includes("\\u0000")) return invalid();
  if (id) {
    const patch = details.partial().safeParse(input);
    const revision = req.headers.get("if-match")?.match(/^"([1-9]\d*)"$/)?.[1];
    if (!patch.success || !Object.keys(patch.data).length || !revision)
      return invalid();
    const current = await db.query(
      `select ${columns},(select permission from vakil.grants g where g.matter=m.id and g.firm=m.firm) as permission from vakil.matters m where id=$1 for update`,
      [id],
    );
    const row = current.rows[0];
    if (!row) return missing();
    if (row.permission !== "editor") return failure(403, "forbidden");
    if (String(row.revision) !== revision) return failure(409, "conflict");
    const d = { ...row, ...patch.data };
    const updated = await db.query(
      `update vakil.matters set name=$2,court=$3,stage=$4,hearing=$5,notes=$6,actor=vakil.current_member(),revision=revision+1,updated_at=clock_timestamp() where id=$1 returning ${columns}`,
      [id, d.name, d.court, d.stage, d.hearing || null, d.notes],
    );
    return updated.rowCount ? NextResponse.json(updated.rows[0]) : missing();
  }
  const key = z.uuid().safeParse(req.headers.get("idempotency-key"));
  const parsed = details.safeParse(input);
  if (!key.success || !parsed.success) return invalid();
  const d = parsed.data;
  const fingerprint = hash(JSON.stringify(d));
  await db.query("select pg_advisory_xact_lock(hashtextextended($1,0))", [
    key.data.toLowerCase(),
  ]);
  const existing = await db.query(
    `select ${columns},fingerprint from vakil.matters where author=vakil.current_member() and request_key=$1`,
    [key.data],
  );
  if (existing.rowCount) {
    const { fingerprint: prior, ...row } = existing.rows[0];
    return prior === fingerprint
      ? NextResponse.json(row)
      : failure(409, "conflict");
  }
  const uuid = randomUUID();
  await db.query(
    `insert into vakil.matters(firm,id,author,actor,request_key,fingerprint,name,court,stage,hearing,notes)
 values(vakil.current_firm(),$1,vakil.current_member(),vakil.current_member(),$2,$3,$4,$5,$6,$7,$8)`,
    [
      uuid,
      key.data,
      fingerprint,
      d.name,
      d.court,
      d.stage,
      d.hearing || null,
      d.notes,
    ],
  );
  const created = await db.query(
    "select " + columns + " from vakil.matters where id=$1",
    [uuid],
  );
  return NextResponse.json(created.rows[0], { status: 201 });
}
