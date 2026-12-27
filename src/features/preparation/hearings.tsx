import { useState } from "react";
import {
  BookMarked,
  CalendarDays,
  FilePlus2,
  History,
  MessageSquare,
  Plus,
  Save,
} from "lucide-react";
import { id, dateLabel, dayKey, type Matter } from "../workspace/model";
import {
  type Context,
  type Draft,
  type Hearing,
  type Revision,
  type Outcome,
  type Issue,
  type Citation,
  reviewProblems,
  newHearing,
} from "./model";
import { EntryForm, DateInput } from "./forms";
import { Block, AddBlock } from "./paragraph";
import { SourceLink, SourcePicker } from "./source";

function RecordOutcome({
  matter,
  cancel,
  record,
}: {
  matter: Matter;
  cancel: () => void;
  record: (outcome: Outcome, follow?: Issue) => void;
}) {
  const [source, setSource] = useState<Citation>();
  const [assign, setAssign] = useState(false);
  return (
    <EntryForm
      title="Record hearing outcome"
      action="Close hearing"
      cancel={cancel}
      submit={(read) => {
        const result = {
          id: id(),
          date: read("date"),
          notes: read("outcome"),
          nextDate: read("next"),
          source,
        };
        const task = read("task");
        record(
          result,
          assign
            ? {
                id: id(),
                outcomeId: result.id,
                question: "Hearing follow-up · " + dateLabel(result.date),
                accounts: [],
                task,
                owner: read("owner"),
                due: read("due"),
                done: false,
              }
            : undefined,
        );
      }}
    >
      <p>
        This closes the current hearing, keeps its draft and revisions in this
        tab and opens a fresh brief. It updates the calendar.
      </p>
      <DateInput
        label="Hearing date"
        name="date"
        required
        value={matter.hearing || dayKey(new Date())}
      />
      <label>
        Outcome and directions
        <textarea required name="outcome" rows={4} maxLength={8000} />
      </label>
      <SourcePicker
        label="Order (optional)"
        matter={matter}
        value={source}
        onChange={setSource}
      />
      <DateInput label="Next hearing date" name="next" />
      <label className="ws-inline">
        <input
          type="checkbox"
          checked={assign}
          onChange={(e) => setAssign(e.target.checked)}
        />
        Add a follow-up to Evidence
      </label>
      {assign && (
        <>
          <label>
            Follow-up
            <input name="task" required maxLength={500} />
          </label>
          <label>
            Responsible person
            <input name="owner" required maxLength={140} />
          </label>
          <DateInput name="due" label="Due date" />
        </>
      )}
    </EntryForm>
  );
}

function Comments({
  revision,
  add,
}: {
  revision: Revision;
  add: (text: string) => void;
}) {
  return (
    <section className="ws-card ws-pad">
      <h2>
        <MessageSquare size={18} /> Review notes
      </h2>
      <p>Local comments on this revision only. No reviewer is notified.</p>
      {revision.comments.map((comment) => (
        <div key={comment.id} className="prep-block">
          <p className="prep-copy">{comment.text}</p>
          <time>{new Date(comment.time).toLocaleString("en-IN")}</time>
        </div>
      ))}
      <form
        className="ws-form"
        onSubmit={(e) => {
          e.preventDefault();
          const text = String(
            new FormData(e.currentTarget).get("comment"),
          ).trim();
          if (text) {
            add(text);
            e.currentTarget.reset();
          }
        }}
      >
        <label>
          Comment
          <textarea name="comment" required maxLength={3000} rows={3} />
        </label>
        <button className="button secondary">Add note</button>
      </form>
    </section>
  );
}

export function Hearings({ matter, change }: Context) {
  const [selected, setSelected] = useState("");
  const [revisionId, setRevisionId] = useState("");
  const [modal, setModal] = useState<"add" | "outcome" | null>(null);
  const { hearings, issues } = matter.prep;
  const current = hearings[0];
  const hearing = hearings.find((h) => h.id === selected) ?? current;
  const revision = hearing.revisions.find((r) => r.id === revisionId);
  const { outcome } = hearing;
  const locked = !!outcome || !!revision;
  const draft = revision?.draft ?? hearing.draft;
  const problems = reviewProblems(matter, draft);
  const outstanding = issues.filter((i) => !i.done);
  function update(text: string, apply: (h: Hearing) => Hearing) {
    change(matter.id, text, (m) => ({
      ...m,
      prep: {
        ...m.prep,
        hearings: m.prep.hearings.map((h) =>
          h.id === hearing.id ? apply(h) : h,
        ),
      },
    }));
  }
  function patch(partial: Partial<Draft>, event = "") {
    if (!locked)
      update(event, (h) => ({ ...h, draft: { ...h.draft, ...partial } }));
  }
  function snapshot() {
    // All draft edits replace objects. Revisions retain the original paragraphs and anchors.
    const record: Revision = {
      id: id(),
      time: Date.now(),
      draft,
      comments: [],
    };
    update("Brief revision captured", (h) => ({
      ...h,
      revisions: [record, ...h.revisions],
    }));
    setRevisionId(record.id);
  }
  function finish(result: Outcome, follow?: Issue) {
    const next = newHearing();
    change(matter.id, "Hearing outcome recorded", (m) => ({
      ...m,
      hearing: result.nextDate,
      prep: {
        ...m.prep,
        issues: follow ? [follow, ...m.prep.issues] : m.prep.issues,
        hearings: [next, { ...current, outcome: result }, ...hearings.slice(1)],
      },
    }));
    setSelected(current.id);
    setModal(null);
  }
  return (
    <div className="ws-stack">
      <div className="ws-row prep-heading">
        <div>
          <h2>
            <BookMarked size={20} />
            Hearing brief
          </h2>
          <p>
            {locked
              ? "Read-only record"
              : "Working draft · Changes stay in this tab"}
          </p>
        </div>
        <select
          aria-label="Hearing"
          value={hearing.id}
          onChange={(e) => {
            setSelected(e.target.value);
            setRevisionId("");
          }}
        >
          {hearings.map((h, i) => (
            <option key={h.id} value={h.id}>
              {h.outcome
                ? "Hearing " +
                  (hearings.length - i) +
                  " · " +
                  dateLabel(h.outcome.date)
                : "Current · " + dateLabel(matter.hearing)}
            </option>
          ))}
        </select>
      </div>
      {outcome && (
        <section className="ws-card ws-pad">
          <h2>Outcome · {dateLabel(outcome.date)}</h2>
          <p className="prep-copy">{outcome.notes}</p>
          {outcome.source && (
            <SourceLink
              source={outcome.source}
              matter={matter}
              text={outcome.notes}
            />
          )}
          <p>Next hearing · {dateLabel(outcome.nextDate)}</p>
          <button
            className="prep-action"
            onClick={() => {
              setSelected("");
              setRevisionId("");
            }}
          >
            Open current hearing
          </button>
        </section>
      )}
      <div className="prep-layout">
        <div className="ws-stack">
          <section className="ws-card ws-pad">
            <div className="ws-row">
              <h2>
                {revision
                  ? "Revision " +
                    (hearing.revisions.length -
                      hearing.revisions.indexOf(revision))
                  : outcome
                    ? "Closing draft"
                    : "Brief editor"}
              </h2>
              {!locked && (
                <button
                  className="button primary"
                  onClick={() => setModal("add")}
                >
                  <Plus size={16} />
                  Add paragraph
                </button>
              )}
              {revision && (
                <button
                  className="button secondary"
                  onClick={() => setRevisionId("")}
                >
                  {outcome ? "Closing draft" : "Back to draft"}
                </button>
              )}
            </div>
            <div className="ws-form">
              <label>
                Relief sought
                <textarea
                  rows={2}
                  readOnly={locked}
                  value={draft.relief}
                  maxLength={8000}
                  onChange={(e) => patch({ relief: e.target.value })}
                />
              </label>
              {!draft.paragraphs.length && !locked && (
                <div className="prep-prompt">
                  <FilePlus2 size={26} />
                  <p>
                    Add a fact, argument or risk. You can bring in a cited event
                    from Chronology or an authority from Research.
                  </p>
                </div>
              )}
              {draft.paragraphs.map((p, i) => (
                <Block
                  key={p.id}
                  matter={matter}
                  value={p}
                  index={i}
                  total={draft.paragraphs.length}
                  update={
                    locked
                      ? undefined
                      : (partial) =>
                          patch({
                            paragraphs: draft.paragraphs.map((row) =>
                              row.id === p.id ? { ...row, ...partial } : row,
                            ),
                          })
                  }
                  move={(delta) => {
                    const list = [...draft.paragraphs];
                    list.splice(i, 1);
                    list.splice(i + delta, 0, p);
                    patch({ paragraphs: list });
                  }}
                  remove={() => {
                    if (confirm("Remove this paragraph from the draft?"))
                      patch(
                        {
                          paragraphs: draft.paragraphs.filter(
                            (row) => row.id !== p.id,
                          ),
                        },
                        "Paragraph removed",
                      );
                  }}
                />
              ))}
              <label>
                Next steps
                <textarea
                  rows={3}
                  readOnly={locked}
                  value={draft.nextSteps}
                  maxLength={5000}
                  onChange={(e) => patch({ nextSteps: e.target.value })}
                />
              </label>
              {!locked && (
                <button
                  className="button secondary"
                  disabled={
                    !draft.relief.trim() &&
                    !draft.paragraphs.length &&
                    !draft.nextSteps.trim()
                  }
                  onClick={snapshot}
                >
                  <Save size={16} />
                  Capture revision
                </button>
              )}
            </div>
          </section>
          {revision && (
            <Comments
              key={revision.id}
              revision={revision}
              add={(text) => {
                const comment = { id: id(), time: Date.now(), text };
                update("Review note added", (h) => ({
                  ...h,
                  revisions: h.revisions.map((r) =>
                    r.id === revision.id
                      ? { ...r, comments: [...r.comments, comment] }
                      : r,
                  ),
                }));
              }}
            />
          )}
        </div>
        <div className="ws-stack">
          <section className="ws-card ws-pad">
            <h2>
              <History size={18} />
              Revisions
            </h2>
            {!hearing.revisions.length && (
              <p>
                Capture a revision to keep a read-only copy and add review
                notes.
              </p>
            )}
            {hearing.revisions.map((r, i) => (
              <button
                className="prep-revision"
                aria-pressed={r === revision}
                key={r.id}
                onClick={() => setRevisionId(r.id)}
              >
                <strong>Revision {hearing.revisions.length - i}</strong>
                <span>
                  {new Date(r.time).toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}{" "}
                  · {r.comments.length} notes
                </span>
              </button>
            ))}
          </section>
          <section className="ws-card ws-pad">
            <h2>Review checklist</h2>
            {problems.map((p) => (
              <p key={p} className="prep-warning">
                {p}
              </p>
            ))}
            {!!outstanding.length && (
              <a
                className="prep-action"
                href={"#matters/" + matter.id + "/evidence"}
              >
                {outstanding.length} outstanding follow-ups
              </a>
            )}
            <p>Sending and approval require a connected reviewer account.</p>
            <div className="prep-actions">
              <button className="button secondary" disabled>
                Send for review
              </button>
              <button className="button secondary" disabled>
                Approve
              </button>
            </div>
          </section>
          {!locked && (
            <button
              className="button primary"
              onClick={() => setModal("outcome")}
            >
              <CalendarDays size={17} />
              Record outcome
            </button>
          )}
        </div>
      </div>
      {modal === "add" && (
        <AddBlock
          matter={matter}
          close={() => setModal(null)}
          add={(row) => {
            patch(
              { paragraphs: [...draft.paragraphs, row] },
              "Brief paragraph added",
            );
            setModal(null);
          }}
        />
      )}
      {modal === "outcome" && (
        <RecordOutcome
          matter={matter}
          cancel={() => setModal(null)}
          record={finish}
        />
      )}
    </div>
  );
}
