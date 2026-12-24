import Link from "next/link";
import { LockKeyhole } from "lucide-react";

const screens = {
  login: {
    title: "Sign in",
    description:
      "Sign-in is unavailable until the private pilot opens. Credential entry is disabled.",
    field: "Professional email",
    type: "email",
    action: "Continue",
  },
  invite: {
    title: "Accept invitation",
    description:
      "Invitation redemption is unavailable. When the pilot opens, use the invitation issued by your firm.",
    field: "Invitation code",
    type: "text",
    action: "Accept invitation",
  },
  mfa: {
    title: "Verify your identity",
    description:
      "Verification is unavailable. Once enabled, this step will ask for a code from your authenticator app after sign-in.",
    field: "Verification code",
    type: "text",
    action: "Verify",
  },
};
export function Access({ screen }: { screen: keyof typeof screens }) {
  const { title, description, field, type, action } = screens[screen];
  return (
    <div className="wrap access">
      <section className="panel">
        <LockKeyhole aria-hidden size={30} />
        <h1>{title}</h1>
        <p>{description}</p>
        <label>
          {field}
          <input type={type} autoComplete="off" disabled />
        </label>
        <button disabled className="button primary">
          {action}
        </button>
        {screen === "login" ? (
          <>
            <Link className="textlink" href="/app">
              Explore the local workspace
            </Link>
            <Link className="textlink" href="/invitation">
              Have an invitation?
            </Link>
            <Link className="textlink" href="/mfa">
              About two-step verification
            </Link>
          </>
        ) : (
          <Link className="textlink" href="/sign-in">
            Back to sign in
          </Link>
        )}
      </section>
    </div>
  );
}
