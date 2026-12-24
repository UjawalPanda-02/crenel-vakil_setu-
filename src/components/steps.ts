import {
  Files,
  CalendarRange,
  ScanSearch,
  BookOpen,
  NotebookPen,
  History,
} from "lucide-react";
export const steps = [
  {
    id: "files",
    icon: Files,
    title: "Case files",
    heading: "Gather the record",
    body: "Start a matter with a checklist of documents you need from the client. Keep English and Telugu originals together, including scans, and distinguish each new version from the one it replaces.",
  },
  {
    id: "timeline",
    icon: CalendarRange,
    title: "Chronology",
    heading: "Put events in order",
    body: "Record an event in your own words and link it to the page that supports it. Keep uncertain dates separate until someone verifies them.",
  },
  {
    id: "evidence",
    icon: ScanSearch,
    title: "Evidence",
    heading: "Compare the accounts",
    body: "Place two conflicting passages side by side. Mark the question that needs answering and assign a colleague to follow up on the missing evidence.",
  },
  {
    id: "research",
    icon: BookOpen,
    title: "Legal research",
    heading: "Connect an authority",
    body: "Keep a judgment, pinpoint citation and your reading of it together. Separate the authorities that support an argument from the evidence that supports a fact.",
  },
  {
    id: "hearing",
    icon: NotebookPen,
    title: "Hearing briefs",
    heading: "Check each citation",
    body: "Write the relief sought and the arguments for court. Open the original page from a factual claim, then return to the same line of the brief to finish your review.",
  },
  {
    id: "history",
    icon: History,
    title: "Case history",
    heading: "Record what changed",
    body: "After court, record the outcome, the next date and who will act on each direction. Preserve the reviewed brief so the team can see what changed before the next hearing.",
  },
];
