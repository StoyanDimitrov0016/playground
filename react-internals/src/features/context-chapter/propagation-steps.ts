/** The tree the propagation figure walks, and its steps for a changed and an unchanged value. */

export interface PropagationNode {
  id: string;
  label: string;
  depth: number;
  /** Contexts in the fiber's `dependencies` list. */
  reads: boolean;
  note: string | null;
}

export const PROPAGATION_ROWS: PropagationNode[] = [
  { id: "app", label: "<App>", depth: 0, reads: false, note: "owns the theme state" },
  { id: "provider", label: "<ThemeContext value={value}>", depth: 1, reads: false, note: null },
  { id: "layout", label: "<Layout>", depth: 2, reads: false, note: "memo, no props" },
  { id: "sidebar", label: "<Sidebar>", depth: 3, reads: false, note: null },
  { id: "content", label: "<Content>", depth: 3, reads: false, note: null },
  { id: "label", label: "<ThemedLabel>", depth: 4, reads: true, note: null },
  { id: "status", label: "<StatusBar>", depth: 3, reads: true, note: null },
];

export type Outcome = "rendered" | "skipped" | "searched";

export type Scenario = "changed" | "same";

export interface PropagationStep {
  focus: string;
  /** Which way the search is going in this step, if it is searching. */
  direction: "up" | "down" | null;
  title: string;
  text: string;
  code: string;
  /** Fibers with work of their own (`fiber.lanes`). */
  lanes: string[];
  /** Fibers with work somewhere below them (`fiber.childLanes`). */
  childLanes: string[];
  outcomes: Record<string, Outcome>;
}

const RENDER_APP = `// beginWork(App): setTheme left an update on App's hook queue
const children = App(props); // useState returns the new theme
reconcileChildren(current, workInProgress, children);`;

const RENDER_PROVIDER = `// updateContextProvider
pushProvider(workInProgress, ThemeContext, newProps.value);
reconcileChildren(current, workInProgress, newProps.children);
// no search for readers here: on to Layout`;

const BAILOUT = `// memo compared Layout's props: equal, and Layout has no update
// bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes)
if ((renderLanes & workInProgress.childLanes) === 0) {
  propagateParentContextChanges(current, workInProgress, renderLanes);
  if ((renderLanes & workInProgress.childLanes) === 0) {
    return null; // skip Layout and everything below it
  }
}
return cloneChildFibers(current, workInProgress); // keep going down`;

const lookUp = (changed: boolean) => `// propagateParentContextChanges: walk up from Layout
const contexts = [];
for (let parent = workInProgress; parent !== null; parent = parent.return) {
  if (parent.tag === ContextProvider) {
    const oldValue = parent.alternate.memoizedProps.value;
    if (!Object.is(parent.pendingProps.value, oldValue)) {
      contexts.push(parent.type);
    }
  }
}
// contexts: ${changed ? "[ThemeContext]" : "[]"}
${changed ? "propagateContextChanges(workInProgress, contexts, renderLanes);" : "// nothing changed: no search down"}`;

const SEARCH_EMPTY = (name: string) => `// propagateContextChanges, at ${name}
let dependency = fiber.dependencies?.firstContext ?? null; // null: ${name} read no context
// nothing to mark; on to the next fiber below Layout`;

const SEARCH_MATCH = (name: string) => `// propagateContextChanges, at ${name}
for (let dep = fiber.dependencies.firstContext; dep !== null; dep = dep.next) {
  if (contexts.includes(dep.context)) { // ThemeContext: a match
    fiber.lanes |= renderLanes; // ${name} has work of its own now
    scheduleContextWorkOnParentPath(fiber.return, renderLanes, workInProgress);
  }
}`;

const CLONE = `// back in bailoutOnAlreadyFinishedWork(Layout)
// renderLanes & workInProgress.childLanes is no longer 0
return cloneChildFibers(current, workInProgress);
// Layout itself was not called. React goes on to its children.`;

const SKIP_SIDEBAR = `// beginWork(Sidebar): same props, no lanes, no childLanes
// bailoutOnAlreadyFinishedWork → propagateParentContextChanges walks up,
// stops at Layout (already searched) and finds nothing new
return null; // Sidebar is skipped`;

const PASS_CONTENT = `// beginWork(Content): same props, no lanes of its own
// bailoutOnAlreadyFinishedWork: childLanes has the render lane
return cloneChildFibers(current, workInProgress); // Content is not called`;

const RENDER_READER = (name: string) => `// beginWork(${name}): fiber.lanes includes renderLanes
prepareToReadContext(workInProgress);
const children = ${name}(props); // useContext → "dark"`;

const SKIP_ALL = `// back in bailoutOnAlreadyFinishedWork(Layout)
// childLanes is still 0: nothing below has work
return null; // Layout, Sidebar, Content, ThemedLabel and StatusBar are all skipped`;

export function buildPropagationSteps(scenario: Scenario): PropagationStep[] {
  const changed = scenario === "changed";
  const steps: PropagationStep[] = [];
  const lanes: string[] = ["app"];
  const childLanes: string[] = [];
  const outcomes: Record<string, Outcome> = {};

  const add = (
    focus: string,
    direction: PropagationStep["direction"],
    title: string,
    text: string,
    code: string,
  ) => {
    steps.push({
      focus,
      direction,
      title,
      text,
      code,
      lanes: [...lanes],
      childLanes: [...childLanes],
      outcomes: { ...outcomes },
    });
  };

  outcomes.app = "rendered";
  add(
    "app",
    null,
    "App renders",
    changed
      ? 'setTheme("dark") put an update on App. React calls App, which returns the provider with a new value object.'
      : "App re-renders for some other reason. The theme is the same, and useMemo returns the same value object as last time.",
    RENDER_APP,
  );

  outcomes.provider = "rendered";
  add(
    "provider",
    null,
    "The provider pushes its value",
    "Rendering a provider does not look for readers. It pushes the value, as in the walk above, and moves on to its child.",
    RENDER_PROVIDER,
  );

  add(
    "layout",
    null,
    "Layout is about to be skipped",
    "memo says Layout's props did not change, and Layout has no update of its own. Nothing below it has work either (childLanes is empty). Before skipping all of it, React checks the providers above.",
    BAILOUT,
  );

  outcomes.provider = "searched";
  add(
    "provider",
    "up",
    "Look up: did a provider's value change?",
    changed
      ? "Walking up the return pointers, React meets the provider and compares its new value with the old one: Object.is says they differ. ThemeContext goes on the list of changed contexts."
      : "Walking up the return pointers, React meets the provider and compares its new value with the old one: Object.is says it is the same object. No context changed.",
    lookUp(changed),
  );

  if (!changed) {
    for (const id of ["layout", "sidebar", "content", "label", "status"]) {
      outcomes[id] = "skipped";
    }

    add(
      "layout",
      null,
      "Skip the whole subtree",
      "childLanes is still empty, so React returns null: none of the five components below the provider is called. That is the whole cost of a stable value.",
      SKIP_ALL,
    );

    return steps;
  }

  add(
    "sidebar",
    "down",
    "Look down: Sidebar",
    "Now React searches Layout's subtree for fibers that read ThemeContext. Sidebar's dependencies list is empty, so there is nothing to mark.",
    SEARCH_EMPTY("Sidebar"),
  );

  add(
    "content",
    "down",
    "Look down: Content",
    "Content reads no context either.",
    SEARCH_EMPTY("Content"),
  );

  lanes.push("label");
  childLanes.push("content", "layout");
  add(
    "label",
    "down",
    "Look down: ThemedLabel matches",
    "ThemedLabel's dependencies list has ThemeContext. React gives it the render's lane, then marks childLanes on every fiber on the way back up to Layout, so the render can find it.",
    SEARCH_MATCH("ThemedLabel"),
  );

  lanes.push("status");
  add(
    "status",
    "down",
    "Look down: StatusBar matches",
    "StatusBar read ThemeContext with use(), which wrote the same kind of item. It gets the lane too. Layout's childLanes is already marked.",
    SEARCH_MATCH("StatusBar"),
  );

  outcomes.layout = "skipped";
  add(
    "layout",
    null,
    "Layout: skipped, but not its children",
    "Back in the bailout, childLanes is no longer empty. React still does not call Layout, but instead of returning null it goes on into Layout's children.",
    CLONE,
  );

  outcomes.sidebar = "skipped";
  add(
    "sidebar",
    null,
    "Sidebar is skipped",
    "No lanes, no childLanes: React skips Sidebar. Its own short walk up stops at Layout, which is already marked as searched, so the search is not repeated.",
    SKIP_SIDEBAR,
  );

  outcomes.content = "skipped";
  add(
    "content",
    null,
    "Content is passed through",
    "Content has no work of its own, so it is not called, but its childLanes leads React down to ThemedLabel.",
    PASS_CONTENT,
  );

  outcomes.label = "rendered";
  add(
    "label",
    null,
    "ThemedLabel renders",
    'ThemedLabel has the render\'s lane, so React calls it. It reads _currentValue, still pushed by the provider above: "dark".',
    RENDER_READER("ThemedLabel"),
  );

  outcomes.status = "rendered";
  add(
    "status",
    null,
    "StatusBar renders",
    "Same for StatusBar. Two components were called below the provider, exactly the two that read the context.",
    RENDER_READER("StatusBar"),
  );

  return steps;
}
