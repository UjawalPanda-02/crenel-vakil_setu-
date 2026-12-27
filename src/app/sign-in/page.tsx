import { Access } from "@/components/access";
import { configured } from "@/server/db";
export const metadata = { title: "Sign in", robots: { index: false } };
export const dynamic = "force-dynamic";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ failed?: string }>;
}) {
  if (!configured()) return <Access screen="login" />;
  return (
    <div className="wrap access">
      <section className="panel">
        <span className="eyebrow">Private pilot</span>
        <h1>Sign in</h1>
        <p>
          Use your firm’s identity provider and complete two-step verification.
          Only approved members can continue.
        </p>
        {(await searchParams).failed && (
          <p role="alert">
            We couldn’t verify your access. Try again or contact your firm
            administrator.
          </p>
        )}
        <form method="post" action="/api/v1/auth/start">
          <button className="button primary">Continue with firm account</button>
        </form>
        <a href="/app" className="textlink">
          Explore the separate local workspace
        </a>
      </section>
    </div>
  );
}
