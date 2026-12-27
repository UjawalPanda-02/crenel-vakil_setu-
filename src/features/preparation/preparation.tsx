import type { Context } from "./model";
import { Chronology, Evidence, Research } from "./records";
import { Hearings } from "./hearings";

export function Preparation({ tab, ...ctx }: Context & { tab: string }) {
  const Panel =
    tab === "chronology"
      ? Chronology
      : tab === "evidence"
        ? Evidence
        : tab === "research"
          ? Research
          : Hearings;
  return (
    <div className="prep">
      <Panel {...ctx} />
    </div>
  );
}
