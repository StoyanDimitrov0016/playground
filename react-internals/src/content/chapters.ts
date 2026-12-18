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
    | "/context"
    | "/transitions"
    | "/lab"
    | "/real";
  group: ChapterGroup;
  number: string;
  title: string;
  short: string;
  /** One sentence under the chapter title: what the chapter covers. */
  lead: string;
  phases: PipelinePhase[];
}

export const CHAPTERS: Chapter[] = [
  {
    to: "/",
    group: "start",
    number: "00",
    title: "The big picture",
    short: "Map",
    lead: "What happens after setState, in six steps.",
    phases: ["trigger", "schedule", "render", "commit", "paint", "passive"],
  },
  {
    to: "/philosophy",
    group: "start",
    number: "01",
    title: "Why React works this way",
    short: "The React way",
    lead: "UI as a function of state: why React re-renders so much, and why your state lives outside your components.",
    phases: ["trigger", "render"],
  },
  {
    to: "/jsx",
    group: "tree",
    number: "02",
    title: "JSX is just function calls",
    short: "JSX",
    lead: "Why we describe UI instead of building it step by step, and what that description turns into.",
    phases: ["trigger"],
  },
  {
    to: "/fibers",
    group: "tree",
    number: "03",
    title: "What a fiber is",
    short: "Fibers",
    lead: "What React keeps for every component, tag and piece of text.",
    phases: ["render"],
  },
  {
    to: "/fiber-trees",
    group: "tree",
    number: "04",
    title: "Two trees and one pointer",
    short: "Trees",
    lead: "How fibers link into a tree, how React walks it, and which fibers survive a render.",
    phases: ["render", "commit"],
  },
  {
    to: "/lifecycle",
    group: "time",
    number: "05",
    title: "Mount, update, unmount",
    short: "Lifecycle",
    lead: "Class methods and effects, and which phase of React each one runs in.",
    phases: ["render", "commit", "passive"],
  },
  {
    to: "/hooks",
    group: "time",
    number: "06",
    title: "Hooks are a linked list",
    short: "Hooks",
    lead: "Where hook state lives, and why the order of calls matters.",
    phases: ["render"],
  },
  {
    to: "/dispatcher",
    group: "time",
    number: "07",
    title: "The dispatcher and updates",
    short: "Dispatcher",
    lead: "How a call to useState reaches React, and what setState really does.",
    phases: ["trigger", "render"],
  },
  {
    to: "/context",
    group: "time",
    number: "08",
    title: "Context: values that skip the props",
    short: "Context",
    lead: "Where a provided value lives, and how a change reaches only the components that read it.",
    phases: ["render"],
  },
  {
    to: "/transitions",
    group: "time",
    number: "09",
    title: "Transitions: urgent and not",
    short: "Transitions",
    lead: "How React tells a keystroke from a slow list, and renders the list without blocking the keystroke.",
    phases: ["schedule", "render"],
  },
  {
    to: "/lab",
    group: "tools",
    number: "10",
    title: "The lab: step through a render",
    short: "Lab",
    lead: "Click a button, then walk through every phase.",
    phases: ["trigger", "schedule", "render", "commit", "paint", "passive"],
  },
  {
    to: "/real",
    group: "tools",
    number: "11",
    title: "Real fibers",
    short: "Real",
    lead: "The same trees, read straight out of the real React 19.",
    phases: ["render", "commit"],
  },
];
