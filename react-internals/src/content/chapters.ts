import type { PipelinePhase } from "./phases";

/** Where a chapter sits in the sidebar. */
export type ChapterGroup = "start" | "tree" | "time" | "tools";

export const CHAPTER_GROUPS: Array<{ id: ChapterGroup; label: string }> = [
  { id: "start", label: "Start here" },
  { id: "tree", label: "From JSX to fibers" },
  { id: "time", label: "Across renders" },
  { id: "tools", label: "Try it" },
];

export interface Chapter {
  to:
    | "/"
    | "/philosophy"
    | "/jsx"
    | "/fibers"
    | "/fiber-trees"
    | "/lifecycle"
    | "/hooks"
    | "/dispatcher"
    | "/lab"
    | "/real";
  group: ChapterGroup;
  number: string;
  title: string;
  short: string;
  blurb: string;
  phases: PipelinePhase[];
}

export const CHAPTERS: Chapter[] = [
  {
    to: "/",
    group: "start",
    number: "00",
    title: "The big picture",
    short: "Map",
    blurb: "What happens after setState, in six steps.",
    phases: ["trigger", "schedule", "render", "commit", "paint", "passive"],
  },
  {
    to: "/philosophy",
    group: "start",
    number: "01",
    title: "Why React works this way",
    short: "The React way",
    blurb: "UI as a function of state, and what that choice costs.",
    phases: ["trigger", "render"],
  },
  {
    to: "/jsx",
    group: "tree",
    number: "02",
    title: "JSX is just function calls",
    short: "JSX",
    blurb: "Tags become function calls that return plain objects.",
    phases: ["trigger"],
  },
  {
    to: "/fibers",
    group: "tree",
    number: "03",
    title: "What a fiber is",
    short: "Fibers",
    blurb: "React's long-lived record of each component, tag and piece of text.",
    phases: ["render"],
  },
  {
    to: "/fiber-trees",
    group: "tree",
    number: "04",
    title: "Two trees and one pointer",
    short: "Trees",
    blurb: "How fibers link up, how React walks them, and the draft tree.",
    phases: ["render", "commit"],
  },
  {
    to: "/lifecycle",
    group: "time",
    number: "05",
    title: "Mount, update, unmount",
    short: "Lifecycle",
    blurb: "The three moments of a component, and the phase each method runs in.",
    phases: ["render", "commit", "passive"],
  },
  {
    to: "/hooks",
    group: "time",
    number: "06",
    title: "Hooks are a linked list",
    short: "Hooks",
    blurb: "Where hook state lives, and why the order of calls matters.",
    phases: ["render"],
  },
  {
    to: "/dispatcher",
    group: "time",
    number: "07",
    title: "The dispatcher and updates",
    short: "Dispatcher",
    blurb: "How useState reaches React, and what setState really does.",
    phases: ["trigger", "render"],
  },
  {
    to: "/lab",
    group: "tools",
    number: "08",
    title: "The lab: step through a render",
    short: "Lab",
    blurb: "Click a button, then walk through every phase.",
    phases: ["trigger", "schedule", "render", "commit", "paint", "passive"],
  },
  {
    to: "/real",
    group: "tools",
    number: "09",
    title: "Real fibers",
    short: "Real",
    blurb: "The same trees, read out of the real React 19.",
    phases: ["render", "commit"],
  },
];
