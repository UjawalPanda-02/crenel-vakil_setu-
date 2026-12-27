import { useState } from "react";
import { CalendarRange, BookOpen, ScanSearch } from "lucide-react";
import { dateLabel, id, matches, type Matter } from "../workspace/model";
import { Empty } from "../workspace/common";
import { AuthorityLine, SourcePicker, SourceLink } from "./source";
import {
  Actions,
  DateInput,
  EntryForm,
  SectionHead,
  type FormActions,
} from "./forms";
import {
  resolve,
  type Context,
  type Fact,
  type Authority,
  type Issue,
  type Citation,
} from "./model";

function FactForm({
  matter,
  initial,
  commit,
  cancel,
}: { matter: Matter } & FormActions<Fact>) {
  const [source, set] = useState(initial?.source);
  return (
    <EntryForm
      title={initial ? "Edit event" : "Add event"}
      action="Apply event"
      cancel={cancel}
      submit={(read) => {
        if (source && resolve(matter, source))
          commit({
            id: initial?.id ?? id(),
            date: read("date"),
            text: read("text"),
            account: read("account"),
            source,
          });
      }}
    >
      <DateInput name="date" label="Event date" value={initial?.date} />
      <p>
        Leave the date blank if uncertain. Include any approximate date in the
        account.
      </p>
      <label>
        Whose account?
        <input
          name="account"
          required
          maxLength={150}
          defaultValue={initial?.account}
        />
      </label>
      <label>
        Fact or allegation
        <textarea
          name="text"
          maxLength={5000}
          rows={3}
          required
          defaultValue={initial?.text}
        />
      </label>
      <SourcePicker required matter={matter} value={source} onChange={set} />
      {(!source || !resolve(matter, source)) && (
        <p>Link an available page to record an event.</p>
      )}
    </EntryForm>
  );
}

function AuthorityForm({
  matter,
  initial,
  commit,
  cancel,
}: { matter: Matter } & FormActions<Authority>) {
  const [source, set] = useState(initial?.source);
  return (
    <EntryForm
      title={initial ? "Edit authority" : "Add authority"}
      action="Apply authority"
      cancel={cancel}
      submit={(read) =>
        commit({
          id: initial?.id ?? id(),
          name: read("name"),
          citation: read("citation"),
          pinpoint: read("pinpoint"),
          notes: read("notes"),
          source,
        })
      }
    >
      <label>
        Authority name
        <input
          required
          name="name"
          maxLength={300}
          defaultValue={initial?.name}
        />
      </label>
      <label>
        Citation
        <input
          required
          name="citation"
          maxLength={400}
          defaultValue={initial?.citation}
        />
      </label>
      <label>
        Pinpoint reference
        <input
          required
          name="pinpoint"
          placeholder="Paragraph, section or page"
          maxLength={160}
          defaultValue={initial?.pinpoint}
        />
      </label>
      <label>
        Research notes
        <textarea
          required
          name="notes"
          maxLength={5000}
          rows={4}
          defaultValue={initial?.notes}
        />
      </label>
      <SourcePicker
        matter={matter}
        value={source}
        onChange={set}
        label="Supporting PDF"
      />
    </EntryForm>
  );
}

function IssueForm({
  matter,
  initial,
  commit,
  cancel,
}: { matter: Matter } & FormActions<Issue>) {
  const [dispute, setDispute] = useState(!!initial?.accounts.length);
  const [a, setA] = useState<Citation | undefined>(
    initial?.accounts[0]?.source,
  );
  const [b, setB] = useState<Citation | undefined>(
    initial?.accounts[1]?.source,
  );
  return (
    <EntryForm
      title={initial ? "Edit issue" : "Add issue"}
      cancel={cancel}
      action="Apply issue"
      submit={(read) => {
        if (dispute && (!a || !b || !resolve(matter, a) || !resolve(matter, b)))
          return;
        commit({
          id: initial?.id ?? id(),
          outcomeId: initial?.outcomeId,
          question: read("question"),
          accounts:
            dispute && a && b
              ? [
                  { text: read("a"), source: a },
                  { text: read("b"), source: b },
                ]
              : [],
          task: read("task"),
          owner: read("owner"),
          due: read("due"),
          done: initial?.done ?? false,
        });
      }}
    >
      <label>
        Issue type
        <select
          value={dispute ? "dispute" : "gap"}
          onChange={(e) => setDispute(e.target.value === "dispute")}
        >
          <option value="gap">Missing evidence</option>
          <option value="dispute">Disputed accounts</option>
        </select>
      </label>
      <label>
        Open question
        <input
          name="question"
          required
          maxLength={300}
          defaultValue={initial?.question}
        />
      </label>
      {dispute && (
        <>
          <label>
            First account
            <textarea
              name="a"
              required
              maxLength={4000}
              defaultValue={initial?.accounts[0]?.text}
            />
          </label>
          <SourcePicker
            matter={matter}
            required
            label="First source"
            value={a}
            onChange={setA}
          />
          <label>
            Competing account
            <textarea
              name="b"
              required
              maxLength={4000}
              defaultValue={initial?.accounts[1]?.text}
            />
          </label>
          <SourcePicker
            matter={matter}
            required
            label="Second source"
            value={b}
            onChange={setB}
          />
          {(!a || !b || !resolve(matter, a) || !resolve(matter, b)) && (
            <p>Both accounts need an available source.</p>
          )}
        </>
      )}
      <label>
        Follow-up
        <input
          name="task"
          required
          maxLength={500}
          defaultValue={initial?.task}
        />
      </label>
      <label>
        Responsible person
        <input
          name="owner"
          required
          maxLength={140}
          defaultValue={initial?.owner}
        />
      </label>
      <DateInput name="due" label="Due date" value={initial?.due} />
    </EntryForm>
  );
}

// Shared local collection operations keep the activity history and record change together.
function useRecords<K extends "facts" | "authorities" | "issues">(
  { matter, change }: Context,
  key: K,
  label: string,
) {
  type Row = Matter["prep"][K][number];
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  function alter(description: string, update: (rows: Row[]) => Row[]) {
    change(matter.id, description, (m) => ({
      ...m,
      prep: { ...m.prep, [key]: update(m.prep[key]) },
    }));
  }
  const actions = (row: Row) => ({
    edit: () => setEditing(row),
    remove: () =>
      alter(label + " removed", (list) => list.filter((i) => i.id !== row.id)),
  });
  const form = editing
    ? {
        initial: editing === "new" ? undefined : editing,
        cancel: () => setEditing(null),
        commit: (row: Row) => {
          alter(label + (editing === "new" ? " added" : " updated"), (list) =>
            editing === "new"
              ? [row, ...list]
              : list.map((i) => (i.id === row.id ? row : i)),
          );
          setEditing(null);
        },
      }
    : null;
  return { form, actions, open: () => setEditing("new"), alter };
}
export function Chronology(ctx: Context) {
  const { matter } = ctx;
  const { form, actions, open } = useRecords(ctx, "facts", "Event");
  const facts = matter.prep.facts;
  const sorted = facts
    .filter((f) => f.date)
    .sort((a, b) => a.date.localeCompare(b.date));
  const unknown = facts.filter((f) => !f.date);
  return (
    <div className="ws-stack">
      <SectionHead
        title="Case chronology"
        icon={CalendarRange}
        info="Record each account in your own words and cite the page."
        action="Add event"
        open={open}
      />
      {form && <FactForm matter={matter} {...form} />}
      {!facts.length && (
        <Empty>Start with a PDF in Documents, then link the first event.</Empty>
      )}
      {[sorted, unknown].map(
        (group, index) =>
          group.length > 0 && (
            <section className="prep-timeline" key={index}>
              {index === 1 && <h3>Uncertain dates</h3>}
              {group.map((f) => (
                <article key={f.id} className="ws-card ws-pad">
                  <div className="ws-row">
                    <strong>
                      {f.date ? dateLabel(f.date) : "Date uncertain"}
                    </strong>
                    <Actions {...actions(f)} />
                  </div>
                  <h3>{f.account}</h3>
                  <p className="prep-copy">{f.text}</p>
                  <SourceLink matter={matter} source={f.source} text={f.text} />
                </article>
              ))}
            </section>
          ),
      )}
    </div>
  );
}
export function Evidence(ctx: Context) {
  const { matter } = ctx;
  const { form, actions, open, alter } = useRecords(ctx, "issues", "Issue");
  const issues = matter.prep.issues;
  return (
    <div className="ws-stack">
      <SectionHead
        title="Evidence review"
        icon={ScanSearch}
        info="Compare competing accounts and track what is still missing."
        action="Add issue"
        open={open}
      />
      {form && <IssueForm matter={matter} {...form} />}
      {!issues.length && <Empty>No evidence issues recorded.</Empty>}
      {issues.map((i) => (
        <article key={i.id} className="ws-card ws-pad">
          <div className="ws-row">
            <span className="prep-tag">
              {i.accounts.length
                ? "Disputed accounts"
                : i.outcomeId
                  ? "Hearing follow-up"
                  : "Missing evidence"}
            </span>
            <Actions {...actions(i)} />
          </div>
          <h3>{i.question}</h3>
          {i.accounts.length > 0 && (
            <div className="prep-pair">
              {i.accounts.map((a, j) => (
                <div key={j} className="prep-account">
                  <strong>{j ? "Competing account" : "First account"}</strong>
                  <p className="prep-copy">{a.text}</p>
                  <SourceLink matter={matter} source={a.source} text={a.text} />
                </div>
              ))}
            </div>
          )}
          <label className="ws-inline">
            <input
              type="checkbox"
              checked={i.done}
              onChange={() =>
                alter(
                  i.done ? "Follow-up reopened" : "Follow-up completed",
                  (list) =>
                    list.map((item) =>
                      item.id === i.id ? { ...item, done: !item.done } : item,
                    ),
                )
              }
            />
            {i.task}
          </label>
          <p>
            {i.done ? "Completed" : "Outstanding"} · {i.owner}
            {i.due && " · Due " + dateLabel(i.due)}
          </p>
        </article>
      ))}
    </div>
  );
}
export function Research(ctx: Context) {
  const { matter } = ctx;
  const { form, actions, open } = useRecords(ctx, "authorities", "Authority");
  const [query, set] = useState("");
  const authorities = matter.prep.authorities.filter((a) =>
    matches([a.name, a.citation, a.pinpoint, a.notes].join(" "), query),
  );
  return (
    <div className="ws-stack">
      <SectionHead
        title="Research library"
        icon={BookOpen}
        info="Keep your authorities, pinpoint references and interpretations together."
        action="Add authority"
        open={open}
      />
      {form && <AuthorityForm matter={matter} {...form} />}
      <input
        type="search"
        aria-label="Search research"
        placeholder="Search authorities and notes"
        value={query}
        onChange={(e) => set(e.target.value)}
      />
      {!authorities.length && (
        <Empty>
          {query
            ? "No matching authorities."
            : "No authorities entered for this matter."}
        </Empty>
      )}
      {authorities.map((a) => (
        <article key={a.id} className="ws-card ws-pad">
          <div className="ws-row">
            <AuthorityLine {...a} />
            <Actions {...actions(a)} />
          </div>
          <p className="prep-copy">{a.notes}</p>
          {a.source && (
            <SourceLink matter={matter} source={a.source} text={a.notes} />
          )}
        </article>
      ))}
    </div>
  );
}
