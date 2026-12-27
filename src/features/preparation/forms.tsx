import { useRef, type ReactNode } from "react";
import { Plus, PenLine, Trash2, type LucideIcon } from "lucide-react";
import { Modal } from "../workspace/common";

export type FormActions<T> = {
  initial?: T;
  commit: (record: T) => void;
  cancel: () => void;
};
export function EntryForm({
  title,
  submit,
  cancel,
  children,
  action = "Apply",
}: {
  title: string;
  submit: (field: (key: string) => string) => void;
  cancel: () => void;
  children: ReactNode;
  action?: string;
}) {
  const touched = useRef(false);
  function close() {
    if (!touched.current || confirm("Discard this form?")) cancel();
  }
  return (
    <Modal title={title} close={close}>
      <form
        className="ws-form"
        autoComplete="off"
        onChange={() => {
          touched.current = true;
        }}
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          for (const field of form.querySelectorAll<
            HTMLInputElement | HTMLTextAreaElement
          >("input[required],textarea[required]")) {
            field.setCustomValidity(field.value.trim() ? "" : "Enter a value.");
            if (!field.reportValidity()) return;
          }
          const values = new FormData(form);
          submit((key) => String(values.get(key) ?? "").trim());
        }}
        onInput={(e) => {
          if (
            e.target instanceof HTMLInputElement ||
            e.target instanceof HTMLTextAreaElement
          )
            e.target.setCustomValidity("");
        }}
      >
        {children}
        <div className="ws-row">
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button type="submit" className="button primary">
            {action}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function DateInput({
  name,
  label,
  value,
  required = false,
}: {
  name: string;
  label: string;
  value?: string;
  required?: boolean;
}) {
  return (
    <label>
      {label}
      <input
        type="date"
        min="1000-01-01"
        max="9999-12-31"
        name={name}
        defaultValue={value}
        required={required}
      />
    </label>
  );
}
export function SectionHead({
  title,
  info,
  action,
  open,
  icon: Icon,
}: {
  title: string;
  info: string;
  action: string;
  open: () => void;
  icon: LucideIcon;
}) {
  return (
    <div className="ws-row prep-heading">
      <div>
        <h2>
          <Icon size={20} />
          {title}
        </h2>
        <p>{info}</p>
      </div>
      <button className="button primary" onClick={open}>
        <Plus size={16} />
        {action}
      </button>
    </div>
  );
}
export function Actions({
  edit,
  remove,
}: {
  edit: () => void;
  remove: () => void;
}) {
  return (
    <div className="prep-actions">
      <button type="button" onClick={edit}>
        <PenLine size={15} />
        Edit
      </button>
      <button
        type="button"
        onClick={() => {
          if (
            confirm(
              "Remove this entry? Copies already in a brief will remain unchanged.",
            )
          )
            remove();
        }}
      >
        <Trash2 size={15} />
        Remove
      </button>
    </div>
  );
}
