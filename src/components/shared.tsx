import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function Brand() {
  return (
    <Link className="brand" href="/" aria-label="Vakil Setu home">
      <svg
        width="42"
        height="42"
        viewBox="0 0 48 48"
        fill="currentColor"
        aria-hidden
      >
        <path d="M1 7h11l12 28L36 7h11L28 45h-8Z" />
        <path d="M15 7h18l-2 5H17Zm3 8h12l-6 14Z" />
      </svg>
      Vakil Setu
    </Link>
  );
}
export function PilotLink() {
  return (
    <Link className="button primary" href="/pilot">
      Request access <ArrowUpRight size={18} aria-hidden />
    </Link>
  );
}
export function Intro({
  label,
  title,
  children,
}: {
  label: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="intro">
      <span className="eyebrow">{label}</span>
      <h1>{title}</h1>
      <p>{children}</p>
    </div>
  );
}
export function Information({
  label,
  title,
  summary,
  items,
}: {
  label: string;
  title: string;
  summary: string;
  items: [string, string][];
}) {
  return (
    <div className="wrap inside">
      <Intro label={label} title={title}>
        {summary}
      </Intro>
      <div className="rows">
        {items.map(([heading, body]) => (
          <section key={heading}>
            <h2>{heading}</h2>
            <p>{body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
