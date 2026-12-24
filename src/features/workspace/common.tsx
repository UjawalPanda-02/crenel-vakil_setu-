import { useEffect, useRef } from "react";
import { X, FolderOpen } from "lucide-react";
import type { Resource } from "./model";

export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      aria-label={title}
    >
      <div className="ws-pad">
        <div className="ws-row">
          <h2>{title}</h2>
          <button onClick={close} aria-label="Close">
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="ws-empty">
      <FolderOpen size={30} strokeWidth={1.4} />
      {children}
    </div>
  );
}
const statusText = {
  disconnected:
    "Workspace connection required. Firm records are unavailable in a local session.",
  loading: "Loading records…",
  denied: "You don’t have access to this record.",
  failed: "Unable to open this record. Go back and try again.",
  stale: "This link is no longer available in this session.",
};
export function ResourceView<T>({
  resource,
  children,
}: {
  resource: Resource<T>;
  children: (data: T) => React.ReactNode;
}) {
  return resource.status === "ready" ? (
    children(resource.data)
  ) : (
    <p role="status" className="ws-notice">
      {statusText[resource.status]}
    </p>
  );
}
