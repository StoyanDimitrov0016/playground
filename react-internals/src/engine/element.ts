import type { ElementType, Props, ReactElement } from "./types";

/**
 * Package: `react`.
 * The JSX compiler turns `<Card title="Hi">text</Card>` into
 * `jsx(Card, { title: "Hi", children: "text" })`. That call just builds an object.
 * Nothing is rendered and `Card` is NOT called here.
 */
export const REACT_ELEMENT_TYPE = Symbol.for("react.transitional.element");

export function jsx(type: ElementType, config: Props | null, maybeKey?: unknown): ReactElement {
  const props: Props = {};
  let key: string | null = null;

  if (maybeKey !== undefined) {
    key = String(maybeKey);
  }

  if (config) {
    for (const [name, value] of Object.entries(config)) {
      if (name === "key") {
        key = String(value);
        continue;
      }

      props[name] = value;
    }
  }

  return { $$typeof: REACT_ELEMENT_TYPE, type, key, props };
}

/** Classic runtime: `React.createElement(type, config, ...children)`. */
export function createElement(
  type: ElementType,
  config: Props | null,
  ...children: unknown[]
): ReactElement {
  const merged: Props = { ...config };

  if (children.length === 1) {
    merged.children = children[0];
  }

  if (children.length > 1) {
    merged.children = children;
  }

  return jsx(type, merged);
}

export const Fragment = Symbol.for("react.fragment");
