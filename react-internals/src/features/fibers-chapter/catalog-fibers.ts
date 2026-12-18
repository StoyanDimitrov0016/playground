/**
 * Every fiber of the small app in the Fibers lesson, as React 19 leaves them right after the first render.
 * Hand-written from React's source so each field can carry a note; trimmed to the fields that
 * matter for reading the tree (flags and lanes are covered in the lab).
 */

export type CatalogValue =
  | { kind: "code"; text: string }
  | { kind: "fiber"; id: CatalogFiberId }
  | { kind: "null" };

export interface CatalogField {
  name: string;
  value: CatalogValue;
  /** What this value means for this particular fiber. */
  note: string | null;
}

export type CatalogFiberId =
  | "root"
  | "app"
  | "main"
  | "h1"
  | "counter"
  | "button"
  | "text-label"
  | "text-colon"
  | "text-count";

export interface CatalogFiber {
  id: CatalogFiberId;
  /** How the fiber is drawn in the tree list. */
  label: string;
  depth: number;
  tagName: string;
  fields: CatalogField[];
}

const code = (text: string): CatalogValue => ({ kind: "code", text });
const fiber = (id: CatalogFiberId): CatalogValue => ({ kind: "fiber", id });
const none: CatalogValue = { kind: "null" };

function field(name: string, value: CatalogValue, note: string | null = null): CatalogField {
  return { name, value, note };
}

const NO_STATE = field("memoizedState", none, "Nothing to remember between renders.");
const NO_QUEUE = field("updateQueue", none);

export const CATALOG_FIBERS: CatalogFiber[] = [
  {
    id: "root",
    label: "HostRoot",
    depth: 0,
    tagName: "HostRoot",
    fields: [
      field("tag", code("3"), "The root of the tree, made by createRoot()."),
      field("type", none, "There is no element for it: you never wrote a tag for the root."),
      field("key", none),
      field(
        "stateNode",
        code('FiberRoot { containerInfo: <div id="root">, current: … }'),
        "Not a DOM node but the FiberRoot: the object that holds root.current.",
      ),
      field("return", none, "Nothing above the root."),
      field("child", fiber("app"), "The element you passed to render()."),
      field("sibling", none),
      field("index", code("0")),
      field("pendingProps", none),
      field("memoizedProps", none),
      field(
        "memoizedState",
        code("{ element: <App />, isDehydrated: false, cache: … }"),
        "The root remembers which element it should show.",
      ),
      field(
        "updateQueue",
        code("{ baseState: …, shared: { pending: null } }"),
        "root.render(<App />) is stored here as an update.",
      ),
      field(
        "alternate",
        code("HostRoot (the other tree)"),
        "The only fiber with a twin after the first render: React drafted the first render in it.",
      ),
    ],
  },
  {
    id: "app",
    label: "App",
    depth: 1,
    tagName: "FunctionComponent",
    fields: [
      field("tag", code("0"), "A function component."),
      field("type", code("ƒ App()"), "A reference to your function. React calls it during render."),
      field("key", none),
      field("stateNode", none, "Components have no DOM node of their own."),
      field("return", fiber("root")),
      field("child", fiber("main"), "What App returned."),
      field("sibling", none),
      field("index", code("0")),
      field("pendingProps", code("{}"), "<App /> has no attributes."),
      field("memoizedProps", code("{}")),
      field("memoizedState", none, "App calls no hooks, so its hook list is empty."),
      NO_QUEUE,
      field("alternate", none, "Gets a twin on its first update."),
    ],
  },
  {
    id: "main",
    label: "<main>",
    depth: 2,
    tagName: "HostComponent",
    fields: [
      field("tag", code("5"), "A DOM tag: a host component."),
      field("type", code('"main"'), "The tag name, a string."),
      field("key", none),
      field("stateNode", code("<main> (the real DOM node)")),
      field("return", fiber("app")),
      field("child", fiber("h1"), "Only the first child. The second is reached through sibling."),
      field("sibling", none),
      field("index", code("0")),
      field("pendingProps", code("{ children: [<h1>, <Counter>] }")),
      field("memoizedProps", code("{ children: [<h1>, <Counter>] }")),
      NO_STATE,
      NO_QUEUE,
      field("alternate", none),
    ],
  },
  {
    id: "h1",
    label: "<h1>",
    depth: 3,
    tagName: "HostComponent",
    fields: [
      field("tag", code("5")),
      field("type", code('"h1"')),
      field("key", none),
      field("stateNode", code("<h1> (the real DOM node)")),
      field("return", fiber("main")),
      field(
        "child",
        none,
        'No text fiber: the only child is the string "Hello", so React sets textContent directly.',
      ),
      field("sibling", fiber("counter")),
      field("index", code("0"), "First child of <main>."),
      field("pendingProps", code('{ children: "Hello" }')),
      field("memoizedProps", code('{ children: "Hello" }')),
      NO_STATE,
      NO_QUEUE,
      field("alternate", none),
    ],
  },
  {
    id: "counter",
    label: "Counter",
    depth: 3,
    tagName: "FunctionComponent",
    fields: [
      field("tag", code("0")),
      field("type", code("ƒ Counter()")),
      field("key", none),
      field("stateNode", none),
      field("return", fiber("main"), "Points to the parent fiber, the <main> tag."),
      field("child", fiber("button")),
      field("sibling", none, "The last child of <main>."),
      field("index", code("1"), "Second child of <main>."),
      field("pendingProps", code('{ label: "Clicks" }')),
      field("memoizedProps", code('{ label: "Clicks" }')),
      field(
        "memoizedState",
        code("{ memoizedState: 0, baseState: 0, queue: {…}, next: null }"),
        "The first hook object: useState(0). The Hooks chapter opens it up.",
      ),
      field("updateQueue", none, "Would hold the effect list if Counter used useEffect."),
      field("alternate", none),
    ],
  },
  {
    id: "button",
    label: "<button>",
    depth: 4,
    tagName: "HostComponent",
    fields: [
      field("tag", code("5")),
      field("type", code('"button"')),
      field("key", none),
      field("stateNode", code("<button> (the real DOM node)"), "React put the click handler here."),
      field("return", fiber("counter"), "Its parent fiber is the Counter component."),
      field("child", fiber("text-label"), "Mixed children, so each piece of text gets a fiber."),
      field("sibling", none),
      field("index", code("0")),
      field("pendingProps", code('{ onClick: ƒ, children: ["Clicks", ": ", 0] }')),
      field("memoizedProps", code('{ onClick: ƒ, children: ["Clicks", ": ", 0] }')),
      NO_STATE,
      NO_QUEUE,
      field("alternate", none),
    ],
  },
  textFiber("text-label", '"Clicks"', 0, fiber("text-colon"), "From {label}."),
  textFiber("text-colon", '": "', 1, fiber("text-count"), "The literal text between the braces."),
  textFiber("text-count", '"0"', 2, none, "From {count}. Numbers are stored as strings."),
];

function textFiber(
  id: CatalogFiberId,
  text: string,
  index: number,
  sibling: CatalogValue,
  origin: string,
): CatalogFiber {
  return {
    id,
    label: `#text ${text}`,
    depth: 5,
    tagName: "HostText",
    fields: [
      field("tag", code("6"), "A piece of text: a host text fiber."),
      field("type", none, "Text has no type, not even its parent's: the text is in the props."),
      field("key", none),
      field("stateNode", code(`Text node ${text}`), "A real DOM Text node."),
      field("return", fiber("button"), "The nearest parent fiber, a DOM tag here."),
      field("child", none, "Text is always a leaf."),
      field("sibling", sibling),
      field("index", code(String(index))),
      field("pendingProps", code(text), `For text, the props are the string itself. ${origin}`),
      field("memoizedProps", code(text)),
      NO_STATE,
      NO_QUEUE,
      field("alternate", none),
    ],
  };
}
