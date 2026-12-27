"use client";
import { useState, useEffect, useRef } from "react";
import {
  LayoutDashboard,
  FolderOpen,
  Files,
  ListChecks,
  Users,
  Settings2,
  Plus,
  ArrowLeft,
  Menu,
  ChevronRight,
  Monitor,
  ShieldCheck,
  X,
  PenLine,
} from "lucide-react";
import { initialPreparation } from "../preparation/model";
import dynamic from "next/dynamic";
import { Activity, Checklist, MatterList, MatterForm } from "./matters";
import { Documents } from "./documents";
import { Team, Settings } from "./preferences";
import { ResourceView } from "./common";
import { id, dateLabel, type Matter, type Change } from "./model";

// Local date and timezone belong to the browser.
const Dashboard = dynamic(
  () => import("./dashboard").then((mod) => mod.Dashboard),
  { ssr: false, loading: () => <p role="status">Opening dashboard…</p> },
);
const nav = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "matters", label: "Matters", icon: FolderOpen },
  { key: "documents", label: "Documents", icon: Files },
  { key: "checklist", label: "Client checklist", icon: ListChecks },
  { key: "team", label: "Team & access", icon: Users },
  { key: "settings", label: "Settings", icon: Settings2 },
];
const preparationTabs = ["Chronology", "Evidence", "Research", "Hearings"];
const tabs = [
  "Overview",
  "Documents",
  "Checklist",
  ...preparationTabs,
  "Activity",
];
const Preparation = dynamic(
  () =>
    import("../preparation/preparation").then((module) => module.Preparation),
  { loading: () => <p role="status">Opening matter…</p> },
);

export function Workspace() {
  const [matters, setMatters] = useState<Matter[]>([]);
  const [form, setForm] = useState<Matter | "new" | null>(null);
  const [route, setRoute] = useState("dashboard");
  const [menu, setMenu] = useState(false);
  const [compact, setCompact] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const [key, matterId, tab = "overview"] = route.split("/");
  const current = nav.find((n) => n.key === key) ?? nav[0];
  const matter = matters.find((m) => m.id === matterId);
  const dirty = !!matters.length || !!form;
  useEffect(() => {
    function navigate() {
      if (location.hash === "#main") return;
      setRoute(location.hash.slice(1) || "dashboard");
      setMenu(false);
      window.scrollTo({ top: 0, behavior: "instant" });
      title.current?.focus({ preventScroll: true });
    }
    function restore(e: PageTransitionEvent) {
      if (e.persisted) {
        setMatters([]);
        setForm(null);
      }
    }
    window.addEventListener("pageshow", restore);
    window.addEventListener("hashchange", navigate);
    if (location.hash) navigate();
    return () => {
      window.removeEventListener("hashchange", navigate);
      window.removeEventListener("pageshow", restore);
    };
  }, []);
  useEffect(() => {
    if (!dirty) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const change: Change = (target, text, update) => {
    const event = { text, time: Date.now() };
    setMatters((list) =>
      list.map((m) =>
        m.id !== target
          ? m
          : { ...update(m), events: text ? [event, ...m.events] : m.events },
      ),
    );
  };
  const recent = [...matters].sort(
    (a, b) => b.events[0].time - a.events[0].time,
  );
  const create = () => setForm("new");
  return (
    <div className="workspace" data-compact={compact}>
      <aside className="ws-rail">
        <div className="ws-row">
          <a href="#dashboard" className="brand" onClick={() => setMenu(false)}>
            <svg
              aria-hidden
              width={36}
              height={36}
              viewBox="0 0 48 48"
              fill="currentColor"
            >
              <path d="M1 7h11l12 28L36 7h11L28 45h-8Z" />
              <path d="M15 7h18l-2 5H17Zm3 8h12l-6 14Z" />
            </svg>
            Vakil Setu
          </a>
          <button
            aria-label="Toggle navigation"
            aria-controls="ws-links"
            aria-expanded={menu}
            className="ws-toggle"
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
        <div id="ws-links" data-open={menu}>
          <nav aria-label="Workspace" onClick={() => setMenu(false)}>
            {nav.map(({ key: k, icon: Icon, label }, i) => (
              <div key={k}>
                {(i === 0 || i === 4) && (
                  <span>{i ? "Administration" : "Workspace"}</span>
                )}
                <a href={"#" + k} aria-current={key === k ? "page" : undefined}>
                  <Icon size={19} strokeWidth={1.65} />
                  {label}
                </a>
              </div>
            ))}
          </nav>
          <div className="ws-bottom">
            <ShieldCheck size={20} />
            <strong>Local session</strong>
            <p>Only in this tab. Reloading clears your work.</p>
          </div>
          <a href="/" target="_blank" rel="noreferrer" className="ws-back">
            <ArrowLeft size={17} /> Website (new tab)
          </a>
        </div>
      </aside>
      <div className="ws-main">
        <div className="ws-top">
          <div>
            Workspace <ChevronRight size={15} />
            {current.label}
          </div>
          <span>
            <Monitor size={15} /> Local only
          </span>
        </div>
        <div className="ws-content">
          <div className="ws-heading ws-row">
            <h1 ref={title} tabIndex={-1}>
              {matter?.name || current.label}
            </h1>
            {matter ? (
              <button
                className="button secondary"
                onClick={() => setForm(matter)}
              >
                <PenLine size={16} />
                Edit matter
              </button>
            ) : (
              ["dashboard", "matters"].includes(key) && (
                <button className="button primary" onClick={create}>
                  <Plus size={18} />
                  New matter
                </button>
              )
            )}
          </div>
          <p className="ws-subtitle">
            Use authorized public or redacted material only. Reloading clears
            this session.
          </p>
          {key === "dashboard" ? (
            <Dashboard matters={recent} create={create} />
          ) : key === "matters" && !matterId ? (
            <MatterList matters={recent} />
          ) : key === "documents" ? (
            <Documents matters={matters} change={change} />
          ) : key === "checklist" ? (
            <Checklist matters={matters} change={change} />
          ) : key === "team" ? (
            <Team />
          ) : key === "settings" ? (
            <Settings
              compact={compact}
              setCompact={setCompact}
              reset={() => {
                if (
                  confirm(
                    "Permanently clear this tab’s matters, documents and preferences?",
                  )
                ) {
                  setMatters([]);
                  setCompact(false);
                  location.hash = "dashboard";
                }
              }}
            />
          ) : matter && key === "matters" ? (
            <>
              <div className="ws-tabs">
                {tabs.map((name) => (
                  <a
                    key={name}
                    aria-current={
                      tab === name.toLowerCase() ? "page" : undefined
                    }
                    href={"#matters/" + matter.id + "/" + name.toLowerCase()}
                  >
                    {name}
                  </a>
                ))}
              </div>
              {tab === "documents" ? (
                <Documents key={matter.id} matters={[matter]} change={change} />
              ) : tab === "checklist" ? (
                <Checklist matters={[matter]} change={change} />
              ) : preparationTabs.some((name) => name.toLowerCase() === tab) ? (
                <Preparation
                  key={matter.id + tab}
                  tab={tab}
                  matter={matter}
                  change={change}
                />
              ) : tab === "activity" ? (
                <Activity matters={[matter]} />
              ) : (
                <div className="ws-columns">
                  <section className="ws-card ws-pad">
                    <h2>Matter details</h2>
                    <dl>
                      {[
                        ["Court", matter.court],
                        ["Stage", matter.stage],
                        ["Next hearing", dateLabel(matter.hearing)],
                        ["Notes", matter.notes],
                      ].map(([label, value]) => (
                        <div key={label}>
                          <dt>{label}</dt>
                          <dd>{value || "Not entered"}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                  <div className="ws-stack">
                    <a
                      className="ws-card ws-pad"
                      href={"#matters/" + matter.id + "/documents"}
                    >
                      <Files />
                      <h2>Documents</h2>
                      {matter.documents.length} in this matter
                    </a>
                    <a
                      className="ws-card ws-pad"
                      href={"#matters/" + matter.id + "/checklist"}
                    >
                      <ListChecks />
                      <h2>Client checklist</h2>
                      {matter.items.filter((i) => !i.received).length}{" "}
                      outstanding
                    </a>
                  </div>
                </div>
              )}
            </>
          ) : (
            <ResourceView resource={{ status: "stale" }}>
              {() => null}
            </ResourceView>
          )}
        </div>
      </div>
      {form && (
        <MatterForm
          matter={form === "new" ? undefined : form}
          close={() => setForm(null)}
          submit={(data) => {
            if (form === "new") {
              const item: Matter = {
                ...data,
                id: id(),
                documents: [],
                prep: initialPreparation(),
                items: [],
                events: [{ text: "Matter created", time: Date.now() }],
              };
              setMatters((list) => [item, ...list]);
              location.hash = "matters/" + item.id;
            } else
              change(form.id, "Details updated", (m) => ({ ...m, ...data }));
            setForm(null);
          }}
        />
      )}
    </div>
  );
}
