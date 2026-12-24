import { useState, useRef } from "react";
import { ChevronRight, Plus, Trash2, Search } from "lucide-react";
import {
  dateLabel,
  id,
  matches,
  type Matter,
  type Change,
  type Details,
} from "./model";
import { Empty, Modal } from "./common";

export function MatterForm({
  matter,
  submit,
  close,
}: {
  matter?: Matter;
  submit: (data: Details) => void;
  close: () => void;
}) {
  const edited = useRef(false);
  function dismiss() {
    if (!edited.current || confirm("Discard the changes in this form?"))
      close();
  }
  return (
    <Modal title={matter ? "Edit matter" : "New matter"} close={dismiss}>
      <p className="ws-note">
        Temporary session · Use only public or redacted information.
      </p>
      <form
        className="ws-form"
        onChange={() => {
          edited.current = true;
        }}
        autoComplete="off"
        onSubmit={(e) => {
          e.preventDefault();
          const values = new FormData(e.currentTarget);
          const read = (key: string) => String(values.get(key) ?? "").trim();
          submit({
            name: read("name"),
            court: read("court"),
            stage: read("stage"),
            hearing: read("hearing"),
            notes: read("notes"),
          });
        }}
      >
        <label>
          Matter name
          <input
            name="name"
            defaultValue={matter?.name}
            maxLength={140}
            required
            pattern=".*\S.*"
          />
        </label>
        <label>
          Court
          <input name="court" defaultValue={matter?.court} maxLength={120} />
        </label>
        <label>
          Stage
          <input name="stage" defaultValue={matter?.stage} maxLength={100} />
        </label>
        <label>
          Next hearing
          <input
            name="hearing"
            type="date"
            min="1000-01-01"
            max="9999-12-31"
            defaultValue={matter?.hearing}
          />
        </label>
        <label>
          Notes
          <textarea
            name="notes"
            defaultValue={matter?.notes}
            maxLength={4000}
            rows={3}
          />
        </label>
        <div className="ws-row">
          <button type="button" onClick={dismiss}>
            Cancel
          </button>
          <button className="button primary">
            {matter ? "Apply changes" : "Create matter"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function MatterList({
  matters,
  compact = false,
}: {
  matters: Matter[];
  compact?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const list = compact
    ? matters.slice(0, 5)
    : matters.filter(
        (m) =>
          matches([m.name, m.court, m.stage].join(" "), query) &&
          (!filter ||
            (filter === "scheduled"
              ? !!m.hearing
              : filter === "pending"
                ? m.items.some((i) => !i.received)
                : !m.hearing)),
      );
  return (
    <div className="ws-card">
      {compact ? (
        <div className="ws-row ws-pad">
          <h2>Recent matters</h2>
          <a href="#matters">View all</a>
        </div>
      ) : (
        <div className="ws-tools ws-pad">
          <label className="ws-search">
            <Search size={17} />
            <input
              type="search"
              aria-label="Search matters"
              placeholder="Search by matter, court or stage"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <select
            aria-label="Filter matters"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">All matters</option>
            <option value="scheduled">Hearing scheduled</option>
            <option value="none">No hearing date</option>
            <option value="pending">Outstanding items</option>
          </select>
        </div>
      )}
      {list.length ? (
        list.map((m) => (
          <a className="ws-entry" key={m.id} href={"#matters/" + m.id}>
            <div>
              <strong>{m.name}</strong>
              <p>
                {[m.court, m.stage].filter(Boolean).join(" · ") ||
                  "Court and stage unspecified"}
              </p>
            </div>
            <span>{dateLabel(m.hearing)}</span>
            <ChevronRight size={18} />
          </a>
        ))
      ) : (
        <Empty>
          {matters.length
            ? "No matching matters. Change your search or filter."
            : "No matters in this session yet."}
        </Empty>
      )}
    </div>
  );
}

export function Activity({
  matters,
  limit,
}: {
  matters: Matter[];
  limit?: number;
}) {
  const entries = matters
    .flatMap((m) =>
      m.events.map((event) => ({ ...event, name: m.name, id: m.id })),
    )
    .sort((a, b) => b.time - a.time)
    .slice(0, limit);
  return (
    <section className="ws-card">
      <div className="ws-pad">
        <h2>Recent activity</h2>
      </div>
      {entries.length ? (
        entries.map((event, i) => (
          <a className="ws-entry" href={"#matters/" + event.id} key={i}>
            <div>
              <strong>{event.text}</strong>
              <p>{event.name}</p>
            </div>
            <time>
              {new Date(event.time).toLocaleString("en-IN", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </time>
          </a>
        ))
      ) : (
        <Empty>Activity will appear here as you work.</Empty>
      )}
    </section>
  );
}

export function Checklist({
  matters,
  change,
}: {
  matters: Matter[];
  change: Change;
}) {
  const [pending, setPending] = useState(false);
  return (
    <div className="ws-stack">
      <label className="ws-inline">
        <input
          type="checkbox"
          checked={pending}
          onChange={(e) => setPending(e.target.checked)}
        />{" "}
        Show outstanding only
      </label>
      {!matters.length && (
        <Empty>Create a matter to start a client checklist.</Empty>
      )}
      {matters.map((m) => (
        <section className="ws-card ws-pad" key={m.id}>
          <h2>{m.name}</h2>
          <p>
            {m.items.filter((i) => i.received).length} of {m.items.length}{" "}
            received
          </p>
          <form
            className="ws-tools"
            autoComplete="off"
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const item = {
                id: id(),
                title: String(new FormData(form).get("item")).trim(),
                received: false,
              };
              if (!item.title) return;
              change(m.id, "Checklist item added", (current) => ({
                ...current,
                items: [...current.items, item],
              }));
              form.reset();
            }}
          >
            <input
              aria-label="Document requested"
              name="item"
              maxLength={150}
              required
              pattern=".*\S.*"
              placeholder="Document requested"
            />
            <button className="button primary">
              <Plus size={16} /> Add item
            </button>
          </form>
          {m.items
            .filter((i) => !pending || !i.received)
            .map((item) => (
              <div className="ws-row ws-item" key={item.id}>
                <label className="ws-inline">
                  <input
                    type="checkbox"
                    checked={item.received}
                    onChange={() =>
                      change(
                        m.id,
                        item.received ? "Item reopened" : "Item received",
                        (current) => ({
                          ...current,
                          items: current.items.map((i) =>
                            i.id === item.id
                              ? { ...i, received: !i.received }
                              : i,
                          ),
                        }),
                      )
                    }
                  />
                  {item.title}
                </label>
                <button
                  aria-label={"Remove " + item.title}
                  onClick={() => {
                    if (confirm("Remove this checklist item?"))
                      change(m.id, "Checklist item removed", (current) => ({
                        ...current,
                        items: current.items.filter((i) => i.id !== item.id),
                      }));
                  }}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            ))}
        </section>
      ))}
    </div>
  );
}
