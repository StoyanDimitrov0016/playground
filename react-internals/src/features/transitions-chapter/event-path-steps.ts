/** A click followed from the browser to a lane on the fiber tree, one step at a time. */

export interface PathRow {
  id: string;
  label: string;
  kind: string;
  depth: number;
  /** The handler prop on a host element, if it has one. */
  handler: string | null;
}

export const PATH_ROWS: PathRow[] = [
  { id: "container", label: '<div id="root">', kind: "container", depth: 0, handler: null },
  { id: "hostRoot", label: "HostRoot", kind: "tag 3", depth: 1, handler: null },
  { id: "app", label: "App", kind: "function", depth: 2, handler: null },
  {
    id: "toolbar",
    label: '<div className="toolbar">',
    kind: "host, tag 5",
    depth: 3,
    handler: "onClick={logClick}",
  },
  { id: "counter", label: "Counter", kind: "function", depth: 4, handler: null },
  {
    id: "button",
    label: "<button>",
    kind: "host, tag 5",
    depth: 5,
    handler: "onClick={increment}",
  },
];

export interface PathStep {
  title: string;
  text: string;
  code: string;
  /** Rows to highlight in this step. */
  focus: string[];
  /** `ReactDOMSharedInternals.p`, the update priority React has set. */
  priority: string;
  listeners: string[];
  lanes: string[];
  childLanes: string[];
  pendingLanes: string;
}

const BASE = {
  priority: "0 (none)",
  listeners: [] as string[],
  lanes: [] as string[],
  childLanes: [] as string[],
  pendingLanes: "0",
};

export const PATH_STEPS: PathStep[] = [
  {
    ...BASE,
    title: "createRoot: one listener per event type",
    text: "React never adds a listener to your <button>. When you call createRoot, it adds one listener for every event type it supports to the container, for both the capture and the bubble phase.",
    code: `// listenToAllSupportedEvents(container)
allNativeEvents.forEach((domEventName) => {
  listenToNativeEvent(domEventName, false, container); // bubble
  listenToNativeEvent(domEventName, true, container); // capture
});`,
    focus: ["container"],
  },
  {
    ...BASE,
    priority: "2 (DiscreteEventPriority)",
    title: "The click bubbles up to the container",
    text: "You click the button. The browser's native event bubbles up the DOM until it reaches #root, where React's listener runs. \"click\" is a discrete event, so the listener sets the update priority to 2 before doing anything else.",
    code: `// the listener React added for "click"
function dispatchDiscreteEvent(domEventName, flags, container, nativeEvent) {
  ReactSharedInternals.T = null; // not inside a transition
  ReactDOMSharedInternals.p = DiscreteEventPriority; // 2
  dispatchEvent(domEventName, flags, container, nativeEvent);
}`,
    focus: ["container"],
  },
  {
    ...BASE,
    priority: "2 (DiscreteEventPriority)",
    title: "From the DOM node to its fiber",
    text: "nativeEvent.target is the <button> element. When React created that element it stored the fiber on it under a hidden key, so finding the fiber is a property read.",
    code: `// getClosestInstanceFromNode(nativeEvent.target)
const targetFiber = button["__reactFiber$x8k2"]; // set when the node was created
// button["__reactProps$x8k2"] holds its current props, onClick included`,
    focus: ["button"],
  },
  {
    ...BASE,
    priority: "2 (DiscreteEventPriority)",
    listeners: ["increment (on <button>)", "logClick (on .toolbar)"],
    title: "Collect the handlers along the return path",
    text: 'Starting at the button\'s fiber, React follows return pointers to the root. At every host element it reads the onClick prop. Counter and App are skipped: only DOM elements have event props. This is "bubbling", done on fibers.',
    code: `const listeners = [];
for (let fiber = targetFiber; fiber !== null; fiber = fiber.return) {
  if (fiber.tag === HostComponent) {
    const props = fiber.stateNode["__reactProps$x8k2"];
    if (props.onClick) listeners.push(props.onClick);
  }
}
// [increment, logClick]`,
    focus: ["button", "counter", "toolbar", "app", "hostRoot"],
  },
  {
    ...BASE,
    priority: "2 (DiscreteEventPriority)",
    listeners: ["increment (on <button>)", "logClick (on .toolbar)"],
    title: "Run them, innermost first",
    text: "React wraps the native event in one SyntheticEvent and calls the handlers in order. If one calls e.stopPropagation(), the loop stops there.",
    code: `const event = new SyntheticMouseEvent("onClick", "click", targetFiber, nativeEvent);
for (const listener of listeners) {
  if (event.isPropagationStopped()) break;
  listener(event); // increment runs first
}`,
    focus: ["button"],
  },
  {
    ...BASE,
    priority: "2 (DiscreteEventPriority)",
    listeners: ["increment (on <button>)", "logClick (on .toolbar)"],
    title: "setCount asks for a lane",
    text: "increment calls setCount. The update needs a lane, and requestUpdateLane takes it from the priority the listener set a few steps ago: 2, which is SyncLane. The lane comes from the event, not from Counter.",
    code: `function increment() {
  setCount((c) => c + 1);
}
// dispatchSetState → requestUpdateLane(fiber)
//   no transition running, so: resolveUpdatePriority() → 2
// update = { lane: 2 (SyncLane), action: c => c + 1, next: null }`,
    focus: ["counter"],
  },
  {
    ...BASE,
    priority: "2 (DiscreteEventPriority)",
    listeners: ["increment (on <button>)", "logClick (on .toolbar)"],
    lanes: ["counter"],
    pendingLanes: "2 (SyncLane)",
    title: "Park the update, mark the fiber",
    text: "The update is not applied yet. React parks it in a side array, writes the lane on Counter's fiber and on the root. A render will be needed, and the root now knows which lane it is for.",
    code: `// dispatchSetState → enqueueConcurrentHookUpdate
concurrentQueues.push(counterFiber, hookQueue, update, lane); // parked
counterFiber.lanes |= lane;
// scheduleUpdateOnFiber
root.pendingLanes |= lane; // markRootUpdated
ensureRootIsScheduled(root); // queues a microtask`,
    focus: ["counter", "hostRoot"],
  },
  {
    ...BASE,
    priority: "0 (none)",
    listeners: [],
    lanes: ["counter"],
    childLanes: ["toolbar", "app", "hostRoot"],
    pendingLanes: "2 (SyncLane)",
    title: "The render starts and leaves a trail",
    text: "The event is over and the priority is reset. The microtask sees SyncLane in pendingLanes and starts a render at once, with the loop that never yields. First, the parked update moves into Counter's hook queue, and every ancestor gets the lane in childLanes: the trail the render follows down to Counter.",
    code: `// processRootScheduleInMicrotask (simplified)
if (getNextLanes(root) & SyncLane) {
  performWorkOnRoot(root, SyncLane); // → renderRootSync → prepareFreshStack
}
// finishQueueingConcurrentUpdates → markUpdateLaneFromFiberToRoot
for (let parent = counterFiber.return; parent !== null; parent = parent.return) {
  parent.childLanes |= lane;
}`,
    focus: ["counter", "toolbar", "app", "hostRoot"],
  },
];
