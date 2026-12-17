import type { PipelinePhase } from "./phases";

export interface Chapter {
  to: "/" | "/jsx" | "/fibers" | "/hooks" | "/lab" | "/real";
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
    title: "Fibers and the two trees",
    short: "Fibers",
    blurb: "React's record of each component, kept in two trees.",
    phases: ["render", "commit"],
  },
  {
    to: "/hooks",
    number: "03",
    title: "Hooks are a linked list",
    short: "Hooks",
    blurb: "Where state lives, and why hook order matters.",
    phases: ["trigger", "render"],
  },
  {
    to: "/lab",
    number: "04",
    title: "The lab: step through a render",
    short: "Lab",
    blurb: "Click a button, then walk through every phase.",
    phases: ["trigger", "schedule", "render", "commit", "paint", "passive"],
  },
  {
    to: "/real",
    number: "05",
    title: "Real fibers",
    short: "Real",
    blurb: "The same trees, read out of the real React 19.",
    phases: ["render", "commit"],
  },
];
