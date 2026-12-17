import { REACT_ELEMENT_TYPE } from "./element";
import type { ReactElement } from "./types";

const MAX_LENGTH = 90;

/** Turns any runtime value into a short, human readable preview string. */
export function describe(value: unknown, depth = 0): string {
  const text = describeInner(value, depth);

  if (text.length > MAX_LENGTH) {
    return `${text.slice(0, MAX_LENGTH - 1)}…`;
  }

  return text;
}

function describeInner(value: unknown, depth: number): string {
  if (value === null) {
    return "null";
  }

  if (value === undefined) {
    return "undefined";
  }

  if (typeof value === "string") {
    return JSON.stringify(value);
  }

  if (typeof value === "number" || typeof value === "boolean" || typeof value === "bigint") {
    return String(value);
  }

  if (typeof value === "symbol") {
    return value.toString();
  }

  if (typeof value === "function") {
    return describeFunction(value);
  }

  if (typeof Node !== "undefined" && value instanceof Node) {
    return describeNode(value);
  }

  if (isElement(value)) {
    return describeElement(value);
  }

  if (depth > 1) {
    return Array.isArray(value) ? "[…]" : "{…}";
  }

  if (Array.isArray(value)) {
    const items = value.map((item) => describeInner(item, depth + 1));

    return `[${items.join(", ")}]`;
  }

  const entries = Object.entries(value as Record<string, unknown>).map(
    ([key, item]) => `${key}: ${describeInner(item, depth + 1)}`,
  );

  return `{ ${entries.join(", ")} }`;
}

function describeFunction(fn: Function): string {
  const source = fn.toString();
  const isArrow = !source.startsWith("function") && source.includes("=>");

  if (isArrow) {
    return compactSource(source);
  }

  return `ƒ ${fn.name || "anonymous"}()`;
}

function compactSource(source: string): string {
  return source.replaceAll(/\s+/g, " ").trim();
}

function describeNode(node: Node): string {
  if (node instanceof Text) {
    return `#text ${JSON.stringify(node.data)}`;
  }

  return `<${node.nodeName.toLowerCase()}>`;
}

export function isElement(value: unknown): value is ReactElement {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { $$typeof?: unknown }).$$typeof === REACT_ELEMENT_TYPE
  );
}

export function elementTypeName(type: unknown): string {
  if (typeof type === "string") {
    return type;
  }

  if (typeof type === "function") {
    const named = type as { displayName?: string; name: string };

    return named.displayName ?? (named.name || "Anonymous");
  }

  return "Unknown";
}

function describeElement(element: ReactElement): string {
  const name = elementTypeName(element.type);
  const key = !element.key ? "" : ` key="${element.key}"`;

  return `<${name}${key} />`;
}
