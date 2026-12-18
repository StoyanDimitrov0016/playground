/** The tree the provider-stack figure walks, and every step of that walk, computed up front. */

export type StackNodeKind = "component" | "provider" | "reader";

export interface StackNode {
  id: string;
  label: string;
  kind: StackNodeKind;
  /** The value a provider puts in `_currentValue`. */
  value: string | null;
  children: StackNode[];
}

export const DEFAULT_VALUE = "system";

export const STACK_TREE: StackNode = {
  id: "app",
  label: "App",
  kind: "component",
  value: null,
  children: [
    { id: "toolbar", label: "Toolbar", kind: "reader", value: null, children: [] },
    {
      id: "dark",
      label: '<ThemeContext value="dark">',
      kind: "provider",
      value: "dark",
      children: [
        {
          id: "page",
          label: "Page",
          kind: "component",
          value: null,
          children: [
            { id: "header", label: "Header", kind: "reader", value: null, children: [] },
            {
              id: "light",
              label: '<ThemeContext value="light">',
              kind: "provider",
              value: "light",
              children: [{ id: "card", label: "Card", kind: "reader", value: null, children: [] }],
            },
            { id: "footer", label: "Footer", kind: "reader", value: null, children: [] },
          ],
        },
      ],
    },
  ],
};

export type NodeStatus = "waiting" | "begun" | "completed";

export interface StackStep {
  nodeId: string;
  phase: "begin" | "complete";
  title: string;
  text: string;
  code: string | null;
  /** `ThemeContext._currentValue` after this step. */
  currentValue: string;
  /** Saved outer values, the most recent last. */
  saved: string[];
  /** What this step did to the stack, if anything. */
  stackOp: "push" | "pop" | null;
  status: Record<string, NodeStatus>;
  /** What each reader got back from `useContext`, once it has begun. */
  reads: Record<string, string>;
}

export interface FlatNode {
  node: StackNode;
  depth: number;
}

/** The tree as rows, in the order React begins them. */
export function flattenTree(node: StackNode, depth = 0): FlatNode[] {
  return [{ node, depth }, ...node.children.flatMap((child) => flattenTree(child, depth + 1))];
}

const quote = (value: string) => `"${value}"`;

/** Walks the tree the way React does: begin on the way down, complete on the way back up. */
export function buildStackSteps(root: StackNode): StackStep[] {
  const steps: StackStep[] = [];
  const status: Record<string, NodeStatus> = {};
  const reads: Record<string, string> = {};
  const saved: string[] = [];
  let currentValue = DEFAULT_VALUE;

  const record = (
    node: StackNode,
    phase: StackStep["phase"],
    title: string,
    text: string,
    code: string | null,
    stackOp: StackStep["stackOp"] = null,
  ) => {
    steps.push({
      stackOp,
      nodeId: node.id,
      phase,
      title,
      text,
      code,
      currentValue,
      saved: [...saved],
      status: { ...status },
      reads: { ...reads },
    });
  };

  const visit = (node: StackNode) => {
    status[node.id] = "begun";

    if (node.kind === "provider" && node.value !== null) {
      const outer = currentValue;

      saved.push(outer);
      currentValue = node.value;
      record(
        node,
        "begin",
        `begin ${node.label}`,
        `The provider pushes the slot's old value, ${quote(outer)}, onto the stack, then copies its own value prop, ${quote(node.value)}, into the slot. Its props are read, not changed. Every component called until this provider completes reads ${quote(node.value)}.`,
        `// pushProvider(fiber, ThemeContext, fiber.pendingProps.value)\nstack.push(ThemeContext._currentValue); // saves ${quote(outer)}\nThemeContext._currentValue = fiber.pendingProps.value; // ${quote(node.value)}\n// fiber.pendingProps is still { value: ${quote(node.value)} }: props are only read`,
        "push",
      );
    } else if (node.kind === "reader") {
      reads[node.id] = currentValue;
      record(
        node,
        "begin",
        `begin ${node.label}`,
        currentValue === DEFAULT_VALUE
          ? `${node.label} is not inside any provider, so _currentValue still holds the default from createContext.`
          : `React calls ${node.label}() with its own, unchanged props. Inside, useContext reads ThemeContext._currentValue, which is ${quote(currentValue)} right now, into the local variable theme. No search upwards, no props involved.`,
        `// React calls ${node.label}(props), with props = {}\nfunction ${node.label}() {\n  const theme = useContext(ThemeContext); // reads ThemeContext._currentValue: ${quote(currentValue)}\n  // theme is a local variable now; ${node.label}'s props never held the value\n}`,
      );
    } else {
      record(
        node,
        "begin",
        `begin ${node.label}`,
        `An ordinary component. It does not touch the context; _currentValue stays ${quote(currentValue)}.`,
        "// no context work at this fiber",
      );
    }

    for (const child of node.children) {
      visit(child);
    }

    status[node.id] = "completed";

    if (node.kind === "provider") {
      const restored = saved.pop() ?? DEFAULT_VALUE;

      currentValue = restored;
      record(
        node,
        "complete",
        `complete ${node.label}`,
        `Everything inside the provider is done, so it pops the stack: the value saved at begin, ${quote(restored)}, goes back into the slot. Whatever comes next, outside this provider, reads ${quote(restored)}.`,
        `// popProvider(ThemeContext, fiber)\nThemeContext._currentValue = stack.pop(); // ${quote(restored)}`,
        "pop",
      );
    } else {
      record(
        node,
        "complete",
        `complete ${node.label}`,
        `Nothing to undo: ${node.label} did not change the context.`,
        "// no context work at this fiber",
      );
    }
  };

  visit(root);

  return steps;
}
