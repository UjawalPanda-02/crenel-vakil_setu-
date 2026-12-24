import { useState } from "react";
import Image from "next/image";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  FolderOpen,
  FileText,
  ListChecks,
  ArrowUpRight,
} from "lucide-react";
import { dateLabel, dayKey, type Matter } from "./model";
import { Activity, MatterList } from "./matters";

export function Diary({ matters }: { matters: Matter[] }) {
  const now = new Date();
  const [month, setMonth] = useState(
    () => new Date(now.getFullYear(), now.getMonth(), 1),
  );
  const [day, setDay] = useState("");
  const [year, index] = [month.getFullYear(), month.getMonth()];
  const count = new Date(year, index + 1, 0).getDate();
  const shift = (by: number) => {
    setMonth(new Date(year, index + by, 1));
    setDay("");
  };
  const hearings = matters
    .filter(
      (m) =>
        m.hearing &&
        (day
          ? m.hearing === day
          : m.hearing.startsWith(dayKey(month).slice(0, 7))),
    )
    .sort((a, b) => a.hearing.localeCompare(b.hearing));
  return (
    <section className="ws-card ws-diary">
      <div className="ws-row">
        <h2>Hearing calendar</h2>
        <CalendarDays size={21} />
      </div>
      <div className="ws-row">
        <strong>
          {month.toLocaleDateString("en-IN", {
            month: "long",
            year: "numeric",
          })}
        </strong>
        <div>
          <button aria-label="Previous month" onClick={() => shift(-1)}>
            <ChevronLeft size={17} />
          </button>
          <button aria-label="Next month" onClick={() => shift(1)}>
            <ChevronRight size={17} />
          </button>
        </div>
      </div>
      <div className="ws-grid">
        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((v) => (
          <span key={v}>{v}</span>
        ))}
        {Array.from({ length: count }, (_, i) => {
          const key = dayKey(new Date(year, index, i + 1));
          const has = matters.some((m) => m.hearing === key);
          return (
            <button
              key={key}
              aria-label={dateLabel(key) + (has ? ", hearing scheduled" : "")}
              aria-current={key === dayKey(now) ? "date" : undefined}
              aria-pressed={key === day}
              data-event={has}
              style={
                i
                  ? undefined
                  : { gridColumnStart: 1 + ((month.getDay() + 6) % 7) }
              }
              onClick={() => setDay(day === key ? "" : key)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      <div className="ws-agenda">
        {day && <button onClick={() => setDay("")}>Show whole month</button>}
        {hearings.length ? (
          hearings.map((m) => (
            <a key={m.id} href={"#matters/" + m.id}>
              {dateLabel(m.hearing)} · {m.name}
            </a>
          ))
        ) : (
          <p>No hearings {day ? "on " + dateLabel(day) : "this month"}.</p>
        )}
      </div>
    </section>
  );
}
export function Dashboard({
  matters,
  create,
}: {
  matters: Matter[];
  create: () => void;
}) {
  const stats = [
    {
      icon: FolderOpen,
      label: "Matters",
      url: "matters",
      value: matters.length,
    },
    {
      icon: FileText,
      label: "Documents",
      url: "documents",
      value: matters.reduce((n, m) => n + m.documents.length, 0),
    },
    {
      icon: ListChecks,
      label: "Outstanding items",
      url: "checklist",
      value: matters.reduce(
        (n, m) => n + m.items.filter((i) => !i.received).length,
        0,
      ),
    },
  ];
  return (
    <>
      <div className="ws-stats">
        {stats.map(({ icon: Icon, label, url, value }) => (
          <a key={url} href={"#" + url} className="ws-card">
            <span>
              <Icon size={23} />
            </span>
            <div>
              {label}
              <strong>{value}</strong>
            </div>
            <ArrowUpRight size={17} />
          </a>
        ))}
      </div>
      <div className="ws-columns">
        <div className="ws-stack">
          {matters.length ? (
            <MatterList matters={matters} compact />
          ) : (
            <section className="ws-welcome ws-card">
              <div>
                <span className="eyebrow">Getting started</span>
                <h2>Your first matter</h2>
                <p>
                  Bring your files, client checklist and hearing dates together
                  in one place.
                </p>
                <button className="button primary" onClick={create}>
                  <Plus size={18} />
                  Create matter
                </button>
              </div>
              <Image
                unoptimized
                src="/casefiles.webp"
                width={850}
                height={567}
                alt=""
              />
            </section>
          )}
          <Activity matters={matters} limit={5} />
        </div>
        <Diary matters={matters} />
      </div>
    </>
  );
}
