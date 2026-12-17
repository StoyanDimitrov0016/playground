import { shouldSetTextContent } from "./begin-work";
import {
  flagNames,
  FunctionComponent,
  HostComponent,
  HostRoot,
  HostText,
  laneName,
  NoFlags,
  NoLanes,
  Update,
} from "./constants";
import type { EngineContext } from "./context";
import {
  appendInitialChild,
  createInstance,
  createTextInstance,
  finalizeInitialChildren,
} from "./host-dom";
import { fiberName } from "./snapshot";
import type { Fiber, Props } from "./types";

/**
 * ReactFiberCompleteWork.js `completeWork`: runs on the way back UP the tree.
 * For host fibers it prepares the DOM (off-screen). For every fiber it bubbles
 * flags and lanes to the parent, so commit can skip clean subtrees.
 */
export function completeWork(
  ctx: EngineContext,
  current: Fiber | null,
  workInProgress: Fiber,
): void {
  switch (workInProgress.tag) {
    case HostComponent: {
      completeHostComponent(ctx, current, workInProgress);
      break;
    }
    case HostText: {
      completeHostText(ctx, current, workInProgress);
      break;
    }
    case FunctionComponent:
    case HostRoot: {
      break;
    }
    default: {
      throw new Error(`Unknown fiber tag ${workInProgress.tag}`);
    }
  }

  bubbleProperties(ctx, current, workInProgress);
}

function completeHostComponent(
  ctx: EngineContext,
  current: Fiber | null,
  workInProgress: Fiber,
): void {
  const type = workInProgress.type as string;
  const props = workInProgress.pendingProps as Props;

  if (current && workInProgress.stateNode) {
    if (current.memoizedProps === props) {
      return;
    }

    workInProgress.flags |= Update;

    ctx.emit({
      pkg: "react-reconciler",
      phase: "render",
      subphase: "completeWork",
      fn: "updateHostComponent",
      fiber: workInProgress,
      title: `<${type}> got new props: mark Update`,
      detail:
        "The DOM node already exists. React 19 only marks the fiber with `Update` here. The actual prop diff (`updateProperties`) happens in react-dom during the commit's mutation phase.",
    });

    return;
  }

  const instance = createInstance(type, props, workInProgress);
  const appended = appendAllChildren(instance, workInProgress);

  workInProgress.stateNode = instance;
  finalizeInitialChildren(instance, props);

  ctx.emit({
    pkg: "react-dom",
    phase: "render",
    subphase: "completeWork",
    fn: "createInstance",
    fiber: workInProgress,
    tone: "dom",
    title: `document.createElement("${type}")${appended > 0 ? ` + append ${appended} child node(s)` : ""}`,
    detail: `The node is created **off-screen**: it is not in the document yet. \`appendAllChildren\` attaches the DOM nodes of the child fibers that are already complete, and \`finalizeInitialChildren\` sets props${shouldSetTextContent(props) ? " (including `textContent`)" : ""}. On mount, the whole DOM tree is built this way and inserted with **one** \`Placement\` at commit.`,
  });
}

function completeHostText(ctx: EngineContext, current: Fiber | null, workInProgress: Fiber): void {
  const text = workInProgress.pendingProps as string;

  if (current && workInProgress.stateNode) {
    if (current.memoizedProps !== text) {
      workInProgress.flags |= Update;

      ctx.emit({
        pkg: "react-reconciler",
        phase: "render",
        subphase: "completeWork",
        fn: "completeWork",
        fiber: workInProgress,
        title: `Text changed "${String(current.memoizedProps)}" → "${text}": mark Update`,
      });
    }

    return;
  }

  workInProgress.stateNode = createTextInstance(text);

  ctx.emit({
    pkg: "react-dom",
    phase: "render",
    subphase: "completeWork",
    fn: "createTextInstance",
    fiber: workInProgress,
    tone: "dom",
    title: `document.createTextNode("${text}")`,
  });
}

/** Attach DOM nodes of child host fibers, skipping through component fibers. */
function appendAllChildren(parent: HTMLElement, workInProgress: Fiber): number {
  let count = 0;
  let node = workInProgress.child;

  while (node) {
    if (node.tag === HostComponent || node.tag === HostText) {
      appendInitialChild(parent, node.stateNode as Node);
      count += 1;
    } else if (node.child) {
      node = node.child;
      continue;
    }

    if (node === workInProgress) {
      return count;
    }

    while (!node.sibling) {
      if (!node.return || node.return === workInProgress) {
        return count;
      }

      node = node.return;
    }

    node = node.sibling;
  }

  return count;
}

function bubbleProperties(ctx: EngineContext, current: Fiber | null, completed: Fiber): void {
  const didBailout = current !== null && current.child === completed.child;
  let subtreeFlags = NoFlags;
  let childLanes = NoLanes;

  for (let child = completed.child; child; child = child.sibling) {
    childLanes |= child.lanes | child.childLanes;

    if (!didBailout) {
      subtreeFlags |= child.subtreeFlags | child.flags;
    }
  }

  completed.subtreeFlags = subtreeFlags;
  completed.childLanes = childLanes;

  const flags = flagNames(completed.flags);
  const subtree = flagNames(subtreeFlags);

  ctx.emit({
    pkg: "react-reconciler",
    phase: "render",
    subphase: "completeWork",
    fn: "bubbleProperties",
    fiber: completed,
    title: `completeWork(${fiberName(completed)}): flags [${flags.join(", ") || "none"}], subtree [${subtree.join(", ") || "none"}]`,
    detail: `Children's \`flags | subtreeFlags\` are OR-ed into \`subtreeFlags\`, and their lanes into \`childLanes\` (${laneName(childLanes)}). Commit reads \`subtreeFlags\` to skip whole subtrees with nothing to do.${didBailout ? "\n\nThe children are shared with the current tree (bailout), so their old flags are **not** bubbled." : ""}`,
  });
}
