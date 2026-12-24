import { useState } from "react";
import { ResourceView } from "./common";
const roles = {
  Viewer: "Read the files and checklists of assigned matters.",
  Editor:
    "Read and update assigned matters, add documents and maintain the checklist.",
  Reviewer:
    "Review submitted revisions and approve or return them to the editor.",
  Administrator:
    "Manage firm membership. Case content still requires a matter assignment.",
};
export function Team() {
  const [role, setRole] = useState<keyof typeof roles>("Viewer");
  return (
    <section className="ws-card ws-pad ws-form">
      <h2>Firm members</h2>
      <ResourceView resource={{ status: "disconnected" }}>
        {() => null}
      </ResourceView>
      <label>
        Planned role permissions
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as keyof typeof roles)}
        >
          {Object.keys(roles).map((key) => (
            <option key={key}>{key}</option>
          ))}
        </select>
      </label>
      <p aria-live="polite">{roles[role]}</p>
      <button disabled className="button secondary">
        Invite member
      </button>
    </section>
  );
}
export function Settings({
  compact,
  setCompact,
  reset,
}: {
  compact: boolean;
  setCompact: (value: boolean) => void;
  reset: () => void;
}) {
  return (
    <section className="ws-card ws-pad ws-form">
      <h2>Session preferences</h2>
      <label className="ws-inline">
        <input
          type="checkbox"
          checked={compact}
          onChange={(e) => setCompact(e.target.checked)}
        />
        Compact lists
      </label>
      <p>
        No account is connected. All records, files and preferences are
        temporary. Use only public or redacted material you are authorized to
        open.
      </p>
      <button className="button secondary" onClick={reset}>
        Clear local session
      </button>
    </section>
  );
}
