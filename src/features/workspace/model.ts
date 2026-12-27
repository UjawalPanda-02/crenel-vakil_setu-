export type Bounds = { x: number; y: number; width: number; height: number };
export type Mark = { id: string; page: number; bounds?: Bounds };
export type Version = { id: string; file: File; pages: number; marks: Mark[] };
export type DocumentEntry = { id: string; title: string; versions: Version[] };
export type Item = { id: string; title: string; received: boolean };
export type Details = {
  name: string;
  court: string;
  hearing: string;
  stage: string;
  notes: string;
};
export type Matter = Details & {
  prep: import("../preparation/model").Preparation;
  id: string;
  items: Item[];
  documents: DocumentEntry[];
  events: { text: string; time: number }[];
};
export type Change = (
  id: string,
  description: string,
  update: (matter: Matter) => Matter,
) => void;
export const id = () => crypto.randomUUID();
export const dayKey = (d: Date) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export const dateLabel = (day: string) =>
  day
    ? new Date(day + "T12:00:00").toLocaleDateString("en-IN", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Not scheduled";
export const matches = (text: string, query: string) =>
  text
    .normalize()
    .toLowerCase()
    .includes(query.trim().normalize().toLowerCase());
export type Resource<T> =
  | { status: "disconnected" | "loading" | "denied" | "failed" | "stale" }
  | { status: "ready"; data: T };
