/**
 * Package: `react-dom`, the "host config".
 * The reconciler never touches the DOM itself. It calls these functions instead.
 * React Native or react-three-fiber provide the same functions for their own hosts.
 */
import type { Props } from "./types";

export const internalPropsKey = "__reactProps$sim";
export const internalFiberKey = "__reactFiber$sim";

type NodeWithProps = HTMLElement & { [internalPropsKey]?: Props; [internalFiberKey]?: unknown };

export interface PropChange {
  name: string;
  from: unknown;
  to: unknown;
}

export function createInstance(type: string, props: Props, fiber: unknown): HTMLElement {
  const element = document.createElement(type) as NodeWithProps;

  element[internalPropsKey] = props;
  element[internalFiberKey] = fiber;

  return element;
}

export function createTextInstance(text: string): Text {
  return document.createTextNode(text);
}

export function appendInitialChild(parent: HTMLElement, child: Node): void {
  parent.append(child);
}

/** `setInitialProperties`: apply every prop of a freshly created element. */
export function finalizeInitialChildren(element: HTMLElement, props: Props): void {
  for (const [name, value] of Object.entries(props)) {
    setProp(element, name, null, value);
  }
}

/** React 19 diffs props during commit (`updateProperties`), not in completeWork. */
export function diffProps(oldProps: Props, newProps: Props): PropChange[] {
  const changes: PropChange[] = [];
  const names = new Set([...Object.keys(oldProps), ...Object.keys(newProps)]);

  for (const name of names) {
    const from = oldProps[name];
    const to = newProps[name];

    if (name === "children" && typeof to !== "string" && typeof to !== "number") {
      continue;
    }

    if (!Object.is(from, to)) {
      changes.push({ name, from, to });
    }
  }

  return changes;
}

export function commitUpdate(element: HTMLElement, changes: PropChange[], newProps: Props): void {
  (element as NodeWithProps)[internalPropsKey] = newProps;

  for (const change of changes) {
    setProp(element, change.name, change.from, change.to);
  }
}

export function commitTextUpdate(text: Text, newText: string): void {
  text.data = newText;
}

export function appendChild(parent: Node, child: Node): void {
  parent.appendChild(child);
}

export function insertBefore(parent: Node, child: Node, before: Node): void {
  parent.insertBefore(child, before);
}

export function removeChild(parent: Node, child: Node): void {
  parent.removeChild(child);
}

function setProp(element: HTMLElement, name: string, previous: unknown, value: unknown): void {
  if (name === "children") {
    if (typeof value === "string" || typeof value === "number") {
      element.textContent = String(value);
    }

    return;
  }

  if (name.startsWith("on") && name.length > 2) {
    return;
  }

  if (name === "className") {
    element.className = typeof value === "string" ? value : "";

    return;
  }

  if (name === "style") {
    applyStyle(element, previous, value);

    return;
  }

  if (value === false || value === null || value === undefined) {
    element.removeAttribute(name);

    return;
  }

  if (value === true) {
    element.setAttribute(name, "");

    return;
  }

  element.setAttribute(name, String(value));
}

function applyStyle(element: HTMLElement, previous: unknown, value: unknown): void {
  const before = isStyleObject(previous) ? previous : {};
  const after = isStyleObject(value) ? value : {};

  for (const key of Object.keys(before)) {
    if (!(key in after)) {
      element.style.removeProperty(toKebab(key));
    }
  }

  for (const [key, styleValue] of Object.entries(after)) {
    element.style.setProperty(toKebab(key), String(styleValue));
  }
}

function isStyleObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function toKebab(name: string): string {
  return name.replaceAll(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

/**
 * The event system: one listener on the root container (event delegation).
 * On a click, react-dom walks from the target up through the DOM and collects
 * `onClick` props it stored on each node (`accumulateSinglePhaseListeners`).
 */
export function collectListeners(
  container: HTMLElement,
  target: EventTarget | null,
  propName: string,
): Array<{ node: HTMLElement; listener: (event: unknown) => void }> {
  const listeners: Array<{ node: HTMLElement; listener: (event: unknown) => void }> = [];
  let node = target instanceof Node ? target : null;

  while (node && node !== container) {
    if (node instanceof HTMLElement) {
      const props = (node as NodeWithProps)[internalPropsKey];
      const listener = props?.[propName];

      if (typeof listener === "function") {
        listeners.push({ node, listener: listener as (event: unknown) => void });
      }
    }

    node = node.parentNode;
  }

  return listeners;
}
