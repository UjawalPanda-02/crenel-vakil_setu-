import { Information } from "@/components/shared";
export const metadata = {
  title: "Privacy",
  description:
    "Understand what happens to form entries on the Vakil Setu public site.",
};
export default function Privacy() {
  return (
    <Information
      label="Privacy"
      title="What stays on your device."
      summary="This notice covers the current public website. Registration and account services are not connected."
      items={[
        [
          "Pilot form",
          "Your browser checks the fields as you complete them. The site does not submit entries, save them in browser storage or add you to a mailing list. Your own browser settings may control autofill.",
        ],
        [
          "Site traffic",
          "Like any website, the server receives requests for pages and assets, including your IP address and browser information. We serve fonts and artwork locally and have added no advertising trackers or analytics scripts.",
        ],
        [
          "Client information",
          "Keep names, case numbers, documents and privileged details out of the public forms. The local workspace reads authorized public or redacted PDFs in memory. Nothing is uploaded. Reloading discards your workspace.",
        ],
        [
          "Before enrolment",
          "Before enabling requests, we will publish details about who receives contact information, how long it is kept and how to request changes or deletion.",
        ],
      ]}
    />
  );
}
