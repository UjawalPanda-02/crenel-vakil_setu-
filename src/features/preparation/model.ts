import { id, type Bounds, type Matter, type Change } from "../workspace/model";

export type Context = { matter: Matter; change: Change };
// Copy coordinates and the version ID. Deleting a bookmark must never retarget a citation.
export type Citation = {
  versionId: string;
  name: string;
  number: number;
  page: number;
  bounds?: Bounds;
  label?: string;
};
export type Fact = {
  id: string;
  text: string;
  account: string;
  date: string;
  source: Citation;
};
export type Authority = {
  id: string;
  name: string;
  citation: string;
  pinpoint: string;
  notes: string;
  source?: Citation;
};
export type FollowUp = {
  owner: string;
  due: string;
  task: string;
  done: boolean;
};
export type Issue = {
  id: string;
  question: string;
  outcomeId?: string;
  accounts: { text: string; source: Citation }[];
} & FollowUp;
export type Paragraph = {
  id: string;
  kind: "Fact" | "Argument" | "Risk";
  text: string;
  source?: Citation;
  account?: Pick<Fact, "account" | "date">;
  authority?: Pick<Authority, "name" | "citation" | "pinpoint">;
};
export type Draft = {
  relief: string;
  paragraphs: Paragraph[];
  nextSteps: string;
};
export type Revision = {
  id: string;
  time: number;
  draft: Draft;
  comments: { id: string; time: number; text: string }[];
};
export type Outcome = {
  id: string;
  date: string;
  notes: string;
  nextDate: string;

  source?: Citation;
};
export type Hearing = {
  id: string;
  draft: Draft;
  revisions: Revision[];
  outcome?: Outcome;
};
export type Preparation = {
  facts: Fact[];
  issues: Issue[];
  authorities: Authority[];
  hearings: Hearing[];
};
export function newHearing(): Hearing {
  return {
    id: id(),
    draft: { relief: "", paragraphs: [], nextSteps: "" },
    revisions: [],
  };
}
export function initialPreparation(): Preparation {
  return { facts: [], issues: [], authorities: [], hearings: [newHearing()] };
}
export function resolve(m: Matter, c: Citation) {
  const doc = m.documents.find((d) =>
    d.versions.some((v) => v.id === c.versionId),
  );
  const version = doc?.versions.find((v) => v.id === c.versionId);
  if (
    !version ||
    !Number.isInteger(c.page) ||
    c.page < 1 ||
    c.page > version.pages
  )
    return null;
  return { version, superseded: doc?.versions.at(-1)?.id !== version.id };
}
export function reviewProblems(matter: Matter, draft: Draft) {
  const problems = new Set<string>();
  if (!draft.relief.trim()) problems.add("Enter the relief sought.");
  if (!draft.paragraphs.length) problems.add("Add a paragraph.");
  for (const p of draft.paragraphs) {
    if (!p.text.trim()) problems.add("Complete blank paragraphs.");
    if (p.kind === "Fact" && !p.source)
      problems.add("Link a source to each fact.");
    if (p.source) {
      const cite = p.source;
      const found = resolve(matter, cite);
      if (!found)
        problems.add(
          "A cited source is unavailable. Reattach the correct page before review.",
        );
      else if (found.superseded)
        problems.add(
          "A newer version exists. Check the original citation before review.",
        );
    }
  }
  return [...problems];
}
