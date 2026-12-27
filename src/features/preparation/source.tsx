import { useEffect, useRef, useState, type RefObject } from "react";
import { BookOpen, ArrowLeft, FileSearch } from "lucide-react";
import type { Matter } from "../workspace/model";
import { Reader } from "../workspace/reader";
import { resolve, type Citation } from "./model";

type PickerProps = {
  matter: Matter;
  value?: Citation;
  onChange: (c?: Citation) => void;
  required?: boolean;
  label?: string;
};
export function SourcePicker({
  matter,
  value,
  onChange,
  required = false,
  label = "Source",
}: PickerProps) {
  const versions = matter.documents.flatMap((doc) =>
    doc.versions
      .map((v, i) => ({
        v,
        number: i + 1,
        latest: i === doc.versions.length - 1,
      }))
      .reverse(),
  );
  const version = versions.find(({ v }) => v.id === value?.versionId)?.v;
  return (
    <fieldset className="prep-source">
      <legend>
        {label}
        {required ? " (required)" : ""}
      </legend>
      {!versions.length && <p>Add a PDF in Documents to cite a page.</p>}
      <label>
        PDF version
        <select
          required={required}
          value={value?.versionId ?? ""}
          onChange={(e) => {
            const selected = versions.find(({ v }) => v.id === e.target.value);
            onChange(
              selected
                ? {
                    versionId: selected.v.id,
                    name: selected.v.file.name,
                    number: selected.number,
                    page: 1,
                  }
                : undefined,
            );
          }}
        >
          <option value="">Choose a document</option>
          {value && !version && (
            <option value={value.versionId} disabled>
              Source unavailable
            </option>
          )}
          {versions.map(({ v, number, latest }) => (
            <option key={v.id} value={v.id}>
              {v.file.name} · v{number}
              {latest ? "" : " (earlier)"}
            </option>
          ))}
        </select>
      </label>
      {version && value && (
        <>
          <div className="prep-pair">
            <label>
              PDF page
              <input
                type="number"
                min={1}
                max={version.pages}
                required
                value={value.page || ""}
                onChange={(e) =>
                  onChange({
                    ...value,
                    page: Number(e.target.value),
                    bounds: undefined,
                  })
                }
              />
            </label>
            <label>
              Bundle label
              <input
                maxLength={80}
                placeholder="Optional"
                value={value.label || ""}
                onChange={(e) => onChange({ ...value, label: e.target.value })}
              />
            </label>
          </div>
          {!!version.marks.length && (
            <label>
              Saved selection
              <select
                value={
                  version.marks.find(
                    (m) => m.page === value.page && m.bounds === value.bounds,
                  )?.id ?? ""
                }
                onChange={(e) => {
                  const mark = version.marks.find(
                    (m) => m.id === e.target.value,
                  );
                  onChange({
                    ...value,
                    page: mark?.page ?? value.page,
                    bounds: mark?.bounds,
                  });
                }}
              >
                <option value="">Whole page</option>
                {version.marks.map((m, i) => (
                  <option key={m.id} value={m.id}>
                    {m.bounds ? "Area" : "Page"} {i + 1} · p. {m.page}
                  </option>
                ))}
              </select>
            </label>
          )}
          <p>
            {value.bounds ? "Selected region" : "Full page"} · {version.pages}{" "}
            pages in file
          </p>
        </>
      )}
    </fieldset>
  );
}
type Props = {
  matter: Matter;
  source: Citation;
  text: string;
  editor?: RefObject<HTMLTextAreaElement | null>;
};
function SourceDialog({
  matter,
  source,
  text,
  close,
}: { close: () => void } & Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const record = resolve(matter, source);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="prep-viewer"
      aria-label="Check source"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="ws-row">
        <button className="button secondary" onClick={close}>
          <ArrowLeft size={16} />
          Return to text
        </button>
        <strong>
          {source.name} · v{source.number} · p. {source.page}
        </strong>
      </div>
      <div className="prep-split">
        <section>
          <span className="eyebrow">Cited passage</span>
          <p className="prep-copy">{text}</p>
          {source.label && <p>Bundle · {source.label}</p>}
          {record?.superseded && (
            <p className="prep-warning">
              Viewing the version originally cited. A newer version exists.
            </p>
          )}
        </section>
        {record ? (
          <Reader
            initialPage={source.page}
            version={{
              ...record.version,
              marks: [
                { id: "citation", page: source.page, bounds: source.bounds },
              ],
            }}
          />
        ) : (
          <p>Source unavailable</p>
        )}
      </div>
    </dialog>
  );
}
export function SourceLink(props: Props) {
  const { matter, source, editor } = props;
  const [opened, show] = useState(false);
  const restore = useRef<() => void>(() => {});
  const record = resolve(matter, source);
  const title = source.name + " · v" + source.number + " · p. " + source.page;
  if (!record)
    return <span className="prep-warning">Source unavailable · {title}</span>;
  return (
    <div className="prep-link">
      <button
        type="button"
        onClick={(e) => {
          const target = editor?.current ?? e.currentTarget;
          const top = window.scrollY,
            left = window.scrollX,
            inner = target.scrollTop;
          restore.current = () => {
            target.focus({ preventScroll: true });
            target.scrollTop = inner;
            window.scrollTo({ top, left, behavior: "instant" });
          };
          show(true);
        }}
      >
        <FileSearch size={16} />
        <span>
          {title}
          {source.label && " · " + source.label}
        </span>
      </button>
      {record.superseded && (
        <span className="prep-warning">Newer version available</span>
      )}
      {opened && (
        <SourceDialog
          {...props}
          close={() => {
            show(false);
            requestAnimationFrame(() => restore.current());
          }}
        />
      )}
    </div>
  );
}
export function AuthorityLine({
  name,
  citation,
  pinpoint,
}: {
  name: string;
  citation: string;
  pinpoint: string;
}) {
  return (
    <div className="prep-authority">
      <BookOpen size={16} />
      <span>
        {name} · {citation} · {pinpoint}
      </span>
    </div>
  );
}
