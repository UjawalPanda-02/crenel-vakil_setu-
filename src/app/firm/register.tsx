"use client";
import { Brand } from "@/components/shared";
import { useEffect, useState, useRef } from "react";
import type { Api } from "@/contracts/api";
import styles from "./register.module.css";
type Matter = Api["GET /matters/:matter"]["response"];
const fields = [
  ["name", "Matter name", 200],
  ["court", "Court", 200],
  ["stage", "Stage", 100],
  ["hearing", "Next hearing", 10],
  ["notes", "Notes", 5000],
] as const;
const endpoint = "/api/v1/matters";
export default function Register({ binding }: { binding: string }) {
  const [items, setItems] = useState<Matter[]>([]);
  const [draft, setDraft] = useState<Matter | null | undefined>();
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [load, setLoad] = useState({ search: "", cursor: "" });
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(true);
  const key = useRef("");
  const editor = useRef<HTMLFormElement>(null);
  function revoke() {
    setItems([]);
    setDraft(undefined);
    window.location.replace("/sign-in");
  }
  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ q: load.search });
    if (load.cursor) params.set("cursor", load.cursor);
    fetch(endpoint + "?" + params, {
      headers: { "X-Session-Binding": binding },
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (response) => {
        if (response.status === 401) return revoke();
        if (!response.ok) throw Error();
        const result = await response.json();
        if (!controller.signal.aborted) {
          setItems(result.items);
          setNext(result.next || "");
          setBusy(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setError("Couldn’t load matters. Try searching again.");
          setBusy(false);
        }
      });
    return () => controller.abort();
  }, [load, binding]);
  useEffect(() => {
    const check = () => {
      if (document.hidden || busy) return;
      if (draft)
        fetch(endpoint + "/" + draft.id, {
          headers: { "X-Session-Binding": binding },
        })
          .then((r) => {
            if (r.status === 401) return revoke();
            if (r.status === 404 || r.status === 403) {
              setDraft(undefined);
              setItems([]);
              setError("Matter access unavailable.");
            }
          })
          .catch(() => setError("Unable to verify access."));
      refresh(load.search, load.cursor);
    };
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, [load, draft, busy, binding]);
  function refresh(search: string, cursor = "") {
    setItems([]);
    setBusy(true);
    setError("");
    setNext("");
    setLoad({ search, cursor });
  }
  function edit(row: Matter | null) {
    key.current = crypto.randomUUID();
    setDraft(row);
    setError("");
    requestAnimationFrame(() =>
      editor.current?.querySelector("input")?.focus(),
    );
  }
  return (
    <div className={"wrap " + styles.register}>
      <div className={styles.row}>
        <Brand />
        <button
          className="textlink"
          disabled={busy}
          onClick={async () => {
            try {
              const r = await fetch("/api/v1/session", {
                method: "DELETE",
                headers: { "X-Session-Binding": binding },
              });
              if (r.ok || r.status === 401) return revoke();
            } catch {}
            setError("Sign-out failed. Please retry.");
          }}
        >
          Sign out
        </button>
      </div>
      <span className="eyebrow">Firm workspace</span>
      <h1>Assigned matters</h1>
      <p>
        Only matters assigned to you appear here. Use public or redacted
        information during the pilot.
      </p>
      <div className={styles.columns}>
        <section>
          <form
            className={styles.row}
            onSubmit={(e) => {
              e.preventDefault();
              refresh(query);
            }}
          >
            <input
              aria-label="Search matters"
              placeholder="Search by matter or court"
              value={query}
              maxLength={200}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button className="button secondary" disabled={busy}>
              Search
            </button>
          </form>
          {busy ? (
            <p role="status">Working…</p>
          ) : !error && !items.length ? (
            <p>
              {load.search || load.cursor
                ? "No matching matters."
                : "No matters assigned yet."}
            </p>
          ) : null}
          {items.map((row) => (
            <button
              className={styles.item}
              key={row.id}
              disabled={busy || draft !== undefined}
              onClick={() => edit(row)}
            >
              <strong>{row.name}</strong>
              <span>
                {[row.court, row.stage, row.hearing]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </button>
          ))}
          {next && (
            <button
              className="textlink"
              disabled={busy}
              onClick={() => refresh(load.search, next)}
            >
              Next page
            </button>
          )}
          {load.cursor && (
            <button
              className="textlink"
              disabled={busy}
              onClick={() => refresh(load.search)}
            >
              First page
            </button>
          )}
        </section>
        <section className="panel">
          {error && <p role="alert">{error}</p>}
          {draft === undefined ? (
            <>
              <h2>Register a matter</h2>
              <p>
                Saved in your firm’s database. Your local workspace stays
                separate.
              </p>
              <button
                className="button primary"
                disabled={busy}
                onClick={() => edit(null)}
              >
                New matter
              </button>
            </>
          ) : (
            <form
              ref={editor}
              onSubmit={async (e) => {
                e.preventDefault();
                const body = JSON.stringify(
                  Object.fromEntries(new FormData(e.currentTarget)),
                );
                setBusy(true);
                setError("");
                try {
                  const r = await fetch(
                    endpoint + (draft ? "/" + draft.id : ""),
                    {
                      method: draft ? "PATCH" : "POST",
                      headers: {
                        "X-Session-Binding": binding,
                        "Content-Type": "application/json",
                        ...(draft
                          ? { "If-Match": '"' + draft.revision + '"' }
                          : { "Idempotency-Key": key.current }),
                      },
                      body,
                    },
                  );
                  if (r.status === 401) return revoke();
                  if (r.status === 403 || r.status === 404) {
                    setItems([]);
                    setDraft(undefined);
                    setError(
                      "Editing access unavailable. Search again to refresh.",
                    );
                    setBusy(false);
                    return;
                  }
                  if (!r.ok) {
                    setError(
                      r.status === 409
                        ? "Conflicting revision or earlier submission. Cancel and search again before editing."
                        : "Unable to save. Check the fields and retry.",
                    );
                    setBusy(false);
                    return;
                  }
                  setDraft(undefined);
                  setQuery("");
                  refresh("");
                } catch {
                  setError("Save unconfirmed. Retry with the same entries.");
                  setBusy(false);
                }
              }}
            >
              <h2>{draft ? "Matter details" : "New matter"}</h2>
              {fields.map(([name, label, max]) => (
                <label key={name}>
                  {label}
                  {name === "notes" ? (
                    <textarea
                      disabled={busy}
                      rows={5}
                      name={name}
                      maxLength={max}
                      defaultValue={draft?.notes}
                    />
                  ) : (
                    <input
                      disabled={busy}
                      type={name === "hearing" ? "date" : "text"}
                      required={name === "name"}
                      name={name}
                      maxLength={max}
                      defaultValue={draft?.[name]}
                    />
                  )}
                </label>
              ))}
              <button className="button primary" disabled={busy}>
                Save matter
              </button>
              <button
                type="button"
                className="textlink"
                disabled={busy}
                onClick={() => {
                  setDraft(undefined);
                  refresh(query);
                }}
              >
                Cancel
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
