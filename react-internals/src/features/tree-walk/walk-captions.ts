import type { CatalogFiber } from "~/features/fibers-chapter/catalog-fibers";

import { fiberById, pointerOf, type WalkStep } from "./walk-steps";

/** What React does to this fiber at this step, in one sentence. */
export function describeStep(step: WalkStep): string {
  const fiber = fiberById(step.id);

  if (step.kind === "begin") {
    return describeBegin(fiber);
  }

  return describeComplete(fiber);
}

function describeBegin(fiber: CatalogFiber): string {
  const hasChild = !!pointerOf(fiber, "child");

  if (fiber.tagName === "HostRoot") {
    return "The walk starts at the root, with the element passed to render().";
  }

  if (fiber.tagName === "FunctionComponent") {
    return `React calls ${fiber.label}() and makes a fiber for the element it returns.`;
  }

  if (fiber.tagName === "HostText") {
    return "A text fiber has no children: there is nothing to make.";
  }

  if (!hasChild) {
    return `${fiber.label}'s only child is plain text, kept in its props: no child fiber to make.`;
  }

  return `React makes a fiber for each child of ${fiber.label}.`;
}

function describeComplete(fiber: CatalogFiber): string {
  if (fiber.tagName === "HostRoot") {
    return "Every fiber is complete. The tree is ready for the commit phase.";
  }

  if (fiber.tagName === "FunctionComponent") {
    return `${fiber.label} has no DOM node of its own: React only gathers its children's flags.`;
  }

  if (fiber.tagName === "HostText") {
    return `React creates the DOM Text node for ${fiber.label.replace("#text ", "")}.`;
  }

  if (!pointerOf(fiber, "child")) {
    return `React creates the ${fiber.label} DOM node and sets its text from props.`;
  }

  return `React creates the ${fiber.label} DOM node and appends its children's nodes, already built.`;
}

/** Where the walk goes after this step, e.g. "child → <h1>". Null after the last step. */
export function describeNextMove(next: WalkStep | null): string | null {
  if (!next) {
    return null;
  }

  const label = fiberById(next.id).label;

  if (!next.via) {
    return `no child: complete ${label}`;
  }

  return `${next.via} → ${label}`;
}
