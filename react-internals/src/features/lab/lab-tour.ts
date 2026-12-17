import type { TourStop } from "~/features/tour/use-tour";

export type LabSpot = "app" | "stepper" | "canvas" | "details";

export const LAB_TOUR: ReadonlyArray<TourStop<LabSpot>> = [
  {
    id: "app",
    title: "This is a tiny app",
    body: "It runs on a small copy of React that can pause after every move. Click its button to start an update.",
  },
  {
    id: "stepper",
    title: "These are React's six phases",
    body: "Every update walks through them in order. Press Next to move one phase forward. The card on the left explains the phase you are in.",
  },
  {
    id: "canvas",
    title: "These are React's trees",
    body: "Each box is a fiber: React's record of one component or tag. The top tree is on screen, the one below is the draft React builds. Drag to look around, click a box to open it.",
  },
  {
    id: "details",
    title: "The fine print",
    body: "Every internal function call, the queues React schedules work on, and your compiled code. You never need them to follow along.",
  },
];
