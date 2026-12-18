import type { PipelinePhase } from "./phases";

export interface Chapter {
  to:
    | "/"
    | "/jsx"
    | "/fibers"
    | "/fiber-trees"
    | "/hooks"
    | "/dispatcher"
    | "/lifecycle"
    | "/lab"
    | "/real";
  number: string;
  title: string;
  short: string;
  blurb: string;
  phases: PipelinePhase[];
}

export const CHAPTERS: Chapter[] = [
  {
    to: "/",
    number: "00",
    title: "The big picture",
    short: "Map",
    blurb: "The whole cycle on one screen: phases, packages, and who calls whom.",
    phases: ["trigger", "schedule", "render", "commit", "paint", "passive"],
  },
  {
    to: "/jsx",
    number: "01",
    title: "JSX is just function calls",
    short: "JSX",
    blurb: "Tags become function calls that return plain objects.",
    phases: ["trigger"],
  },
  {
    to: "/fibers",
    number: "02",
    title: "What a fiber is",
    short: "Fibers",
    blurb: "React's long-lived record of each component, tag and piece of text.",
    phases: ["render"],
  },
  {
    to: "/fiber-trees",
    number: "03",
    title: "Two trees and one pointer",
    short: "Trees",
    blurb: "How fibers link up, how React walks them, and the draft tree.",
    phases: ["render", "commit"],
  },
  {
    to: "/hooks",
    number: "04",
    title: "Hooks are a linked list",
    short: "Hooks",
    blurb: "Where hook state lives, and why the order of calls matters.",
    phases: ["render"],
  },
  {
    to: "/dispatcher",
    number: "05",
    title: "The dispatcher and updates",
    short: "Dispatcher",
    blurb: "How useState reaches React, and what setState really does.",
    phases: ["trigger", "render"],
  },
  {
    to: "/lifecycle",
    number: "06",
    title: "Mount, update, unmount",
    short: "Lifecycle",
    blurb: "Class methods and effects, and the phase each one runs in.",
    phases: ["render", "commit", "passive"],
  },
  {
    to: "/lab",
    number: "07",
    title: "The lab: step through a render",
    short: "Lab",
    blurb: "Click a button, then walk through every phase.",
    phases: ["trigger", "schedule", "render", "commit", "paint", "passive"],
  },
  {
    to: "/real",
    number: "08",
    title: "Real fibers",
    short: "Real",
    blurb: "The same trees, read out of the real React 19.",
    phases: ["render", "commit"],
  },
];
