import { describe } from "~/engine";

export type ElementNode =
  | {
      kind: "element";
      id: string;
      typeName: string;
      isComponent: boolean;
      key: string | null;
      props: Array<{ name: string; value: string }>;
      children: ElementNode[];
    }
  | { kind: "text"; id: string; value: string }
  | { kind: "empty"; id: string; value: string };

interface RawElement {
  type: unknown;
  key: string | null;
  props: Record<string, unknown>;
}

function isRawElement(value: unknown): value is RawElement {
  return typeof value === "object" && value !== null && "$$typeof" in value && "props" in value;
}

function typeNameOf(type: unknown): string {
  if (typeof type === "string") {
    return type;
  }

  if (typeof type === "function") {
    return type.name || "Anonymous";
  }

  return String(type);
}

/** Converts what `jsx()` returned into a plain tree the UI can draw. */
export function toElementTree(value: unknown, path = "root"): ElementNode[] {
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => toElementTree(item, `${path}.${index}`));
  }

  if (value === null || value === undefined || typeof value === "boolean") {
    return [{ kind: "empty", id: path, value: String(value) }];
  }

  if (typeof value === "string" || typeof value === "number") {
    return [{ kind: "text", id: path, value: String(value) }];
  }

  if (!isRawElement(value)) {
    return [{ kind: "empty", id: path, value: describe(value) }];
  }

  const props = Object.entries(value.props)
    .filter(([name]) => name !== "children")
    .map(([name, prop]) => ({ name, value: describe(prop) }));

  return [
    {
      kind: "element",
      id: path,
      typeName: typeNameOf(value.type),
      isComponent: typeof value.type === "function",
      key: value.key,
      props,
      children: toElementTree(value.props.children ?? null, `${path}.c`).filter(
        (child) => child.kind !== "empty" || value.props.children !== undefined,
      ),
    },
  ];
}
