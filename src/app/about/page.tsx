import { Intro, PilotLink } from "@/components/shared";
export const metadata = {
  title: "About Crenel",
  description:
    "Meet the founders of Vakil Setu and learn about the proposed private pilot in Andhra Pradesh.",
};
export default function About() {
  return (
    <div className="wrap inside">
      <Intro label="About Vakil Setu" title="Built around the advocate’s day.">
        We’re Crenel Private Limited. We started Vakil Setu with a question.
        When a senior asks where a fact came from, how quickly can the team open
        the exact page?
      </Intro>
      <div className="rows">
        <section>
          <h2>First in Andhra Pradesh</h2>
          <p>
            Six conversations with lawyers shaped our priorities, from Telugu
            case records to checking citations before court. We plan to work
            with civil and commercial litigation teams in Guntur and Vijayawada
            to see where the workflow saves time and where it falls short.
          </p>
        </section>
        <section>
          <h2>The founding team</h2>
          <dl>
            {[
              ["Suraj Sharma", "Founder · Product"],
              ["Rishit Agarwal", "Co-founder · Execution"],
              ["Ujawal Panda", "Co-founder · Engineering"],
            ].map(([person, role]) => (
              <div key={person}>
                <dt>{person}</dt>
                <dd>{role}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
      <PilotLink />
    </div>
  );
}
