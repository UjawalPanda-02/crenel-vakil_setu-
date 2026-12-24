import Link from "next/link";
import { Intro } from "@/components/shared";
import { PilotForm } from "./pilot-form";
export const metadata = {
  title: "Request pilot access",
  description:
    "Learn about Vakil Setu’s planned private pilot for individual advocates and law firms in Andhra Pradesh.",
};
export default function Pilot() {
  return (
    <div className="wrap inside split">
      <div>
        <Intro label="Private pilot" title="Request access">
          Our first pilot is planned for advocates and chambers in Guntur and
          Vijayawada working on civil and commercial matters.
        </Intro>
        <Link className="textlink" href="/privacy">
          How we handle your information
        </Link>
      </div>
      <PilotForm />
    </div>
  );
}
