import { Information } from "@/components/shared";
export const metadata = {
  title: "Security",
  description:
    "Review planned confidentiality controls for the Vakil Setu pilot and current limits on document intake.",
};
export default function Security() {
  return (
    <Information
      label="Security"
      title="Confidentiality starts with access."
      summary="The local workspace opens public or redacted PDFs in your browser. It has no file upload service. These are the controls we plan to verify before inviting firms to work with client material."
      items={[
        [
          "Matter permissions",
          "Firm membership alone should never grant access to a case. Each person must be assigned to the matter, with separate permissions for viewing, editing and review.",
        ],
        [
          "Sign-in and review",
          "We plan to require a second sign-in factor and keep a record of access changes and approvals. A review must identify the exact version a lawyer approved.",
        ],
        [
          "Document handling",
          "The pilot design calls for encrypted private storage and a separate scan before a document becomes readable. We will test isolation between firms and recovery from backups before live intake.",
        ],
        [
          "Retention",
          "Each firm will need to agree on storage location, retention, legal holds and deletion before sharing documents. No external AI service receives files from this site.",
        ],
      ]}
    />
  );
}
