import { useState } from "react";
import { ChevronRight, FileText, Plus, Search, ArrowLeft } from "lucide-react";
import {
  type DocumentEntry,
  type Matter,
  type Change,
  type Version,
  type Mark,
  id,
  matches,
} from "./model";
import { Empty, Modal } from "./common";
import { inspect } from "./pdf";
import { Reader } from "./reader";

type Props = { matters: Matter[]; change: Change };
type Entry = { matter: Matter; doc: DocumentEntry };
function ImportForm({
  matters,
  target,
  close,
  add,
}: {
  matters: Matter[];
  target?: Entry;
  close: () => void;
  add: (matter: string, version: Version) => void;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Modal
      title={target ? "Add version" : "Add document"}
      close={() => {
        if (!busy) close();
      }}
    >
      <form
        className="ws-form"
        autoComplete="off"
        onSubmit={async (e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const file = data.get("pdf") as File;
          setBusy(true);
          setError("");
          try {
            const pages = await inspect(file);
            add(target?.matter.id ?? String(data.get("matter")), {
              id: id(),
              file,
              pages,
              marks: [],
            });
          } catch {
            setError(
              "Cannot open this file. Choose a readable, unlocked PDF up to 50 MB.",
            );
            setBusy(false);
          }
        }}
      >
        <p className="ws-note">
          Open an authorized public or redacted PDF in this tab. No uploads.
          Maximum 50 MB.
        </p>
        {target ? (
          <p>
            New version of <strong>{target.doc.title}</strong> in{" "}
            {target.matter.name}. Prior versions and selections stay separate.
          </p>
        ) : (
          <label>
            Matter
            <select name="matter" required>
              {matters.map((m) => (
                <option value={m.id} key={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          PDF file
          <input
            required
            disabled={busy}
            type="file"
            name="pdf"
            accept=".pdf,application/pdf"
            onChange={() => setError("")}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={busy} className="button primary">
          {busy ? "Checking PDF…" : "Open PDF"}
        </button>
      </form>
    </Modal>
  );
}

export function Documents({ matters, change }: Props) {
  const [active, setActive] = useState("");
  const [version, setVersion] = useState("");
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const entries = matters.flatMap((matter) =>
    matter.documents.map((doc) => ({ matter, doc })),
  );
  const selected = entries.find((e) => e.doc.id === active);
  const current = selected?.doc.versions.find((v) => v.id === version);
  function updateMarks(marks: Mark[]) {
    if (!selected || !current) return;
    change(
      selected.matter.id,
      marks.length > current.marks.length
        ? "Page selection added"
        : "Selection removed",
      (m) => ({
        ...m,
        documents: m.documents.map((d) =>
          d.id === active
            ? {
                ...d,
                versions: d.versions.map((v) =>
                  v.id === current.id ? { ...v, marks } : v,
                ),
              }
            : d,
        ),
      }),
    );
  }
  function add(matter: string, v: Version) {
    const documentId = selected?.doc.id ?? id();
    change(matter, selected ? "Document version added" : "PDF opened", (m) => ({
      ...m,
      documents: selected
        ? m.documents.map((d) =>
            d.id === documentId ? { ...d, versions: [...d.versions, v] } : d,
          )
        : [
            { id: documentId, title: v.file.name, versions: [v] },
            ...m.documents,
          ],
    }));
    setActive(documentId);
    setVersion(v.id);
    setAdding(false);
    setFilter("");
    setQuery("");
  }
  if (!matters.length)
    return (
      <Empty>
        Create a matter before adding a PDF.{" "}
        <a href="#matters">Go to matters</a>
      </Empty>
    );
  const results = entries.filter(
    ({ matter, doc }) =>
      (!filter || matter.id === filter) &&
      matches(
        [matter.name, ...doc.versions.map((v) => v.file.name)].join(" "),
        query,
      ),
  );
  return (
    <>
      {adding && (
        <ImportForm
          matters={matters}
          target={selected}
          close={() => setAdding(false)}
          add={add}
        />
      )}
      {selected && current ? (
        <div className="ws-stack">
          <div className="ws-row">
            <button onClick={() => setActive("")}>
              <ArrowLeft size={17} />
              Document library
            </button>
            <button
              className="button secondary"
              onClick={() => setAdding(true)}
            >
              <Plus size={16} />
              Add version
            </button>
            <button
              onClick={() => {
                if (
                  confirm(
                    "Remove this document, all its versions and selections from this session?",
                  )
                ) {
                  change(selected.matter.id, "Document removed", (m) => ({
                    ...m,
                    documents: m.documents.filter((d) => d.id !== active),
                  }));
                  setActive("");
                }
              }}
            >
              Remove document
            </button>
          </div>
          <div className="ws-row ws-doc">
            <div>
              <h2>{current.file.name}</h2>
              <p>
                {selected.matter.name} · {current.pages} pages
              </p>
            </div>
            <select
              aria-label="Document version"
              value={version}
              onChange={(e) => setVersion(e.target.value)}
            >
              {selected.doc.versions.map((v, i) => (
                <option key={v.id} value={v.id}>
                  Version {i + 1}
                  {i === selected.doc.versions.length - 1 ? " (latest)" : ""}
                </option>
              ))}
            </select>
          </div>
          <Reader key={version} version={current} updateMarks={updateMarks} />
        </div>
      ) : (
        <div className="ws-card">
          <div className="ws-tools ws-pad">
            <label className="ws-search">
              <Search size={17} />
              <input
                type="search"
                aria-label="Search documents"
                placeholder="Search file names or matters"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            {matters.length > 1 && (
              <select
                aria-label="Filter by matter"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="">All matters</option>
                {matters.map((m) => (
                  <option value={m.id} key={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            )}
            <button className="button primary" onClick={() => setAdding(true)}>
              <Plus size={17} />
              Add document
            </button>
          </div>
          {results.length ? (
            results.map(({ matter, doc }) => (
              <button
                key={doc.id}
                className="ws-entry"
                onClick={() => {
                  setActive(doc.id);
                  setVersion(doc.versions.at(-1)!.id);
                }}
              >
                <FileText size={21} />
                <div>
                  <strong>{doc.versions.at(-1)!.file.name}</strong>
                  <p>{matter.name}</p>
                </div>
                <span>v{doc.versions.length}</span>
                <ChevronRight size={18} />
              </button>
            ))
          ) : (
            <Empty>
              {entries.length
                ? "No matching files."
                : "No documents yet. Add a PDF to open the reader."}
            </Empty>
          )}
        </div>
      )}
    </>
  );
}
