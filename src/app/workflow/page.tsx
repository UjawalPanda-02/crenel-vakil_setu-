import { Intro, PilotLink } from "@/components/shared";
import { steps } from "@/components/steps";
export const metadata = {
  title: "Litigation workflow",
  description:
    "Walk through the proposed Vakil Setu workflow from client intake and source-linked chronology to a reviewed hearing brief.",
};
export default function Workflow() {
  return (
    <div className="wrap inside">
      <Intro label="Pilot workflow" title="Follow a matter through court.">
        Six steps in the proposed workspace. Advocates choose the sources, write
        the arguments and make the final call.
      </Intro>
      <div className="rows">
        {steps.map(({ id, icon: Icon, title, heading, body }, index) => (
          <section key={id} id={id}>
            <h2>
              <small>
                0{index + 1} / {title}
              </small>
              {heading}
            </h2>
            <p>{body}</p>
            <Icon aria-hidden size={40} strokeWidth={1.2} />
          </section>
        ))}
      </div>
      <PilotLink />
    </div>
  );
}
