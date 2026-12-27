import { useRef, useState } from "react";
import { ChevronUp, ChevronDown, Trash2, Paperclip } from "lucide-react";
import { type Matter, id } from "../workspace/model";
import { resolve, type Citation, type Paragraph } from "./model";
import { EntryForm } from "./forms";
import { AuthorityLine, SourceLink, SourcePicker } from "./source";

type ParagraphProps = {
  matter: Matter;
  value: Paragraph;
  index: number;
  total: number;
  update?: (patch: Partial<Paragraph>) => void;
  move?: (delta: number) => void;
  remove?: () => void;
};
export function Block({
  matter,
  value,
  index,
  total,
  update,
  move,
  remove,
}: ParagraphProps) {
  const field = useRef<HTMLTextAreaElement>(null);
  const [linking, setLinking] = useState(false);
  const [source, setSource] = useState<Citation>();
  return (
    <article className="prep-block">
      <div className="ws-row">
        <strong>
          {index + 1}. {value.kind}
        </strong>
        {update && (
          <div className="prep-actions">
            <button
              disabled={!index}
              aria-label="Move up"
              onClick={() => move?.(-1)}
            >
              <ChevronUp size={16} />
            </button>
            <button
              disabled={index === total - 1}
              aria-label="Move down"
              onClick={() => move?.(1)}
            >
              <ChevronDown size={16} />
            </button>
            <button aria-label="Remove paragraph" onClick={remove}>
              <Trash2 size={16} />
            </button>
          </div>
        )}
      </div>
      {update ? (
        <textarea
          ref={field}
          rows={4}
          maxLength={12000}
          aria-label={"Paragraph " + (index + 1)}
          value={value.text}
          onChange={(e) => update({ text: e.target.value })}
        />
      ) : (
        <p className="prep-copy">{value.text}</p>
      )}
      {value.account && (
        <p>
          Account by {value.account.account} ·{" "}
          {value.account.date || "Date uncertain"}
        </p>
      )}
      {value.authority && <AuthorityLine {...value.authority} />}
      <div className="ws-row">
        {value.source && (
          <SourceLink
            matter={matter}
            source={value.source}
            editor={field}
            text={value.text}
          />
        )}
        {update && (
          <button
            className="prep-action"
            onClick={() => {
              setSource(value.source);
              setLinking(true);
            }}
          >
            <Paperclip size={15} />
            {value.source ? "Change source" : "Link source"}
          </button>
        )}
      </div>
      {linking && update && (
        <EntryForm
          title="Link source"
          action="Apply citation"
          cancel={() => setLinking(false)}
          submit={() => {
            if (source && !resolve(matter, source)) return;
            update({ source });
            setLinking(false);
          }}
        >
          <SourcePicker
            matter={matter}
            value={source}
            onChange={setSource}
            required={value.kind === "Fact"}
          />
          {source && !resolve(matter, source) && (
            <p role="alert">Choose a valid PDF and page.</p>
          )}
        </EntryForm>
      )}
    </article>
  );
}

export function AddBlock({
  matter,
  add,
  close,
}: {
  matter: Matter;
  add: (p: Paragraph) => void;
  close: () => void;
}) {
  const [kind, setKind] = useState<Paragraph["kind"]>("Fact");
  const [record, setRecord] = useState("");
  const [source, setSource] = useState<Citation>();
  const authority = matter.prep.authorities.find((a) => a.id === record);
  const fact = matter.prep.facts.find((f) => f.id === record);
  return (
    <EntryForm
      title="Add paragraph"
      cancel={close}
      action="Insert paragraph"
      submit={(read) => {
        if (source && !resolve(matter, source)) return;
        add({
          id: id(),
          kind,
          text: read("paragraph"),
          source,
          account: fact
            ? { account: fact.account, date: fact.date }
            : undefined,
          authority: authority
            ? {
                name: authority.name,
                citation: authority.citation,
                pinpoint: authority.pinpoint,
              }
            : undefined,
        });
      }}
    >
      <label>
        Paragraph type
        <select
          value={kind}
          onChange={(e) => {
            setKind(e.target.value as Paragraph["kind"]);
            setRecord("");
            setSource(undefined);
          }}
        >
          <option>Fact</option>
          <option>Argument</option>
          <option>Risk</option>
        </select>
      </label>
      {kind !== "Risk" && (
        <label>
          {kind === "Fact" ? "From chronology" : "From research"}
          <select
            value={record}
            onChange={(e) => {
              const key = e.target.value;
              setRecord(key);
              setSource(
                (kind === "Fact"
                  ? matter.prep.facts
                  : matter.prep.authorities
                ).find((r) => r.id === key)?.source,
              );
            }}
          >
            <option value="">Write a new paragraph</option>
            {kind === "Fact"
              ? matter.prep.facts.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.account} · {f.text.slice(0, 80)}
                  </option>
                ))
              : matter.prep.authorities.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} · {a.pinpoint}
                  </option>
                ))}
          </select>
        </label>
      )}
      {fact && (
        <p>
          Account by {fact.account} · {fact.date || "Date uncertain"}. A copy
          will be added to the brief.
        </p>
      )}
      {authority && <AuthorityLine {...authority} />}
      <label>
        Paragraph text
        <textarea
          key={kind + record}
          rows={4}
          required
          name="paragraph"
          maxLength={12000}
          defaultValue={fact?.text ?? authority?.notes ?? ""}
        />
      </label>
      <SourcePicker matter={matter} value={source} onChange={setSource} />
      {source && !resolve(matter, source) && (
        <p role="alert">
          Choose a valid source or leave the citation blank for now.
        </p>
      )}
    </EntryForm>
  );
}
