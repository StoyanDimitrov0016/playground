import {
  ChildDeletion,
  FunctionComponent,
  HookHasEffect,
  HookLayout,
  HookPassive,
  HostComponent,
  HostRoot,
  HostText,
  includesSomeLane,
  laneName,
  NormalPriority,
  Passive,
  Placement,
  SyncLane,
  Update,
  type Lanes,
} from "./constants";
import type { EngineContext, Work } from "./context";
import { describe } from "./describe";
import {
  appendChild,
  commitTextUpdate,
  commitUpdate,
  diffProps,
  insertBefore,
  removeChild,
} from "./host-dom";
import { scheduleCallback } from "./scheduler";
import { fiberName } from "./snapshot";
import type { Effect, Fiber, FiberRoot, FunctionComponentUpdateQueue, Props } from "./types";

const MutationMask = Placement | Update | ChildDeletion;
const LayoutMask = Update;

/**
 * ReactFiberWorkLoop.js `commitRoot`. Commit is synchronous in React:
 * once it starts it is never interrupted, so the user never sees a half-updated UI.
 */
export function* commitRoot(
  ctx: EngineContext,
  root: FiberRoot,
  finishedWork: Fiber,
  lanes: Lanes,
): Work {
  const remainingLanes = finishedWork.lanes | finishedWork.childLanes;

  root.pendingLanes = remainingLanes;

  ctx.emit({
    pkg: "react-reconciler",
    phase: "commit",
    fn: "commitRoot",
    fiber: finishedWork,
    title: `commitRoot: apply the work-in-progress tree (${laneName(lanes)} done)`,
    detail: `\`markRootFinished\`: lanes still pending on the tree: ${laneName(remainingLanes)}. From now on everything runs **without yielding**. In real React this whole phase happens in one go.`,
  });

  yield;

  ctx.emit({
    pkg: "react-dom",
    phase: "commit",
    subphase: "before mutation",
    fn: "commitBeforeMutationEffects",
    title: "Before mutation: read the DOM before it changes",
    detail:
      "Class components run `getSnapshotBeforeUpdate` here, and react-dom's `prepareForCommit` remembers focus and selection. Our function components have nothing to do in this phase.",
  });

  yield;
  yield* commitMutationEffects(ctx, root, finishedWork);

  root.current = finishedWork;
  ctx.finishedWork = null;

  ctx.emit({
    pkg: "react-reconciler",
    phase: "commit",
    subphase: "mutation",
    fn: "commitRoot",
    fiber: finishedWork,
    tone: "swap",
    title: "root.current = finishedWork: the trees swap",
    detail:
      "One pointer assignment. The work-in-progress tree **becomes** the current tree, and the old current tree becomes the alternate that the next render will recycle. It happens after mutation (so `componentWillUnmount` still sees the old tree) and before layout (so layout effects see the new one).",
  });

  yield;
  yield* commitLayoutEffects(ctx, finishedWork);

  const hasPassive =
    ((finishedWork.flags | finishedWork.subtreeFlags) & Passive) !== 0 ||
    ctx.pendingPassiveDeletions.length > 0;

  ctx.renderLanes = 0;
  ctx.workInProgress = null;

  if (!hasPassive) {
    return;
  }

  ctx.rootWithPendingPassiveEffects = root;
  ctx.pendingPassiveFinishedWork = finishedWork;
  ctx.pendingPassiveEffectsLanes = lanes;

  if (includesSomeLane(lanes, SyncLane)) {
    ctx.emit({
      pkg: "react-reconciler",
      phase: "passive",
      fn: "flushPassiveEffects",
      title: "Discrete (SyncLane) render: flush passive effects now",
      detail:
        "Since React 18, effects caused by a discrete input such as a click are flushed **synchronously at the end of commit**, before the browser paints. The result of the click is then consistent right away.",
    });

    yield;
    yield* flushPassiveEffects(ctx);

    return;
  }

  scheduleCallback(ctx, NormalPriority, "flushPassiveEffects", () => flushPassiveEffects(ctx));
}

// --- Mutation ----------------------------------------------------------------------------

function* commitMutationEffects(ctx: EngineContext, root: FiberRoot, finishedWork: Fiber): Work {
  ctx.emit({
    pkg: "react-reconciler",
    phase: "commit",
    subphase: "mutation",
    fn: "commitMutationEffects",
    title: "Mutation: walk fibers with flags and change the DOM",
    detail:
      "The tree is walked depth-first, but only into subtrees whose `subtreeFlags` contain `Placement | Update | ChildDeletion`. Deletions go first, then children, then the fiber itself.",
  });

  yield;
  yield* commitMutationEffectsOnFiber(ctx, root, finishedWork);
}

function* commitMutationEffectsOnFiber(ctx: EngineContext, root: FiberRoot, fiber: Fiber): Work {
  for (const deleted of fiber.deletions ?? []) {
    yield* commitDeletionEffects(ctx, root, fiber, deleted);
  }

  if (fiber.subtreeFlags & MutationMask) {
    for (let child = fiber.child; child; child = child.sibling) {
      yield* commitMutationEffectsOnFiber(ctx, root, child);
    }
  }

  if (fiber.flags & Placement) {
    yield* commitPlacement(ctx, root, fiber);
    fiber.flags &= ~Placement;
  }

  if (!(fiber.flags & Update)) {
    return;
  }

  const current = fiber.alternate;

  if (fiber.tag === FunctionComponent && current) {
    yield* commitHookEffectListUnmount(ctx, fiber, HookLayout | HookHasEffect, "mutation");
  }

  if (fiber.tag === HostComponent && current) {
    const changes = diffProps(current.memoizedProps as Props, fiber.memoizedProps as Props);

    commitUpdate(fiber.stateNode as HTMLElement, changes, fiber.memoizedProps as Props);
    ctx.domDirty = true;

    ctx.emit({
      pkg: "react-dom",
      phase: "commit",
      subphase: "mutation",
      fn: "commitUpdate",
      fiber,
      tone: "dom",
      title:
        changes.length === 0
          ? `<${fiberName(fiber)}>: props object changed, but no DOM-visible prop did`
          : `<${fiberName(fiber)}>: ${changes.map((change) => change.name).join(", ")}`,
      detail:
        changes.length === 0
          ? "`updateProperties` compared every prop. Only event handlers or children changed, so the DOM is left alone. The stored props (used by the event system) are refreshed."
          : changes
              .map(
                (change) =>
                  `- \`${change.name}\`: ${describe(change.from)} → ${describe(change.to)}`,
              )
              .join("\n"),
    });

    yield;
  }

  if (fiber.tag === HostText && current) {
    commitTextUpdate(fiber.stateNode as Text, fiber.memoizedProps as string);
    ctx.domDirty = true;

    ctx.emit({
      pkg: "react-dom",
      phase: "commit",
      subphase: "mutation",
      fn: "commitTextUpdate",
      fiber,
      tone: "dom",
      title: `textNode.nodeValue = "${String(fiber.memoizedProps)}"`,
    });

    yield;
  }
}

function isHostParent(fiber: Fiber): boolean {
  return fiber.tag === HostComponent || fiber.tag === HostRoot;
}

function getHostParent(root: FiberRoot, fiber: Fiber): Node {
  let parent = fiber.return;

  while (parent) {
    if (parent.tag === HostComponent) {
      return parent.stateNode as Node;
    }

    if (parent.tag === HostRoot) {
      return root.containerInfo;
    }

    parent = parent.return;
  }

  throw new Error("Expected to find a host parent.");
}

/** ReactFiberCommitHostEffects.js `getHostSibling`: the DOM node to insert before. */
function getHostSibling(fiber: Fiber): Node | null {
  let node: Fiber = fiber;

  siblings: while (true) {
    while (!node.sibling) {
      if (!node.return || isHostParent(node.return)) {
        return null;
      }

      node = node.return;
    }

    node = node.sibling;

    while (node.tag !== HostComponent && node.tag !== HostText) {
      if (node.flags & Placement || !node.child) {
        continue siblings;
      }

      node = node.child;
    }

    if (!(node.flags & Placement)) {
      return node.stateNode as Node;
    }
  }
}

function topLevelHostNodes(fiber: Fiber): Node[] {
  if (fiber.tag === HostComponent || fiber.tag === HostText) {
    return [fiber.stateNode as Node];
  }

  const nodes: Node[] = [];

  for (let child = fiber.child; child; child = child.sibling) {
    nodes.push(...topLevelHostNodes(child));
  }

  return nodes;
}

function* commitPlacement(ctx: EngineContext, root: FiberRoot, fiber: Fiber): Work {
  const parent = getHostParent(root, fiber);
  const before = getHostSibling(fiber);
  const nodes = topLevelHostNodes(fiber);

  for (const node of nodes) {
    if (before) {
      insertBefore(parent, node, before);
    } else {
      appendChild(parent, node);
    }
  }

  ctx.domDirty = true;

  const target = parent === root.containerInfo ? "the root container" : describe(parent);
  const how = before ? `insertBefore(…, ${describe(before)})` : "appendChild";

  ctx.emit({
    pkg: "react-dom",
    phase: "commit",
    subphase: "mutation",
    fn: "commitPlacement",
    fiber,
    tone: "dom",
    title: `Placement: ${how} ${nodes.map((node) => describe(node)).join(", ")} into ${target}`,
    detail:
      fiber.tag === FunctionComponent
        ? `${fiberName(fiber)} has no DOM node of its own, so React finds its top-level host children and inserts those. The subtree was already assembled off-screen in \`completeWork\`. This one insertion makes it visible.`
        : "The node (with its whole subtree, already built off-screen) is inserted into the live document.",
  });

  yield;
}

function* commitDeletionEffects(
  ctx: EngineContext,
  root: FiberRoot,
  parentFiber: Fiber,
  deleted: Fiber,
): Work {
  yield* runUnmountLayoutCleanups(ctx, deleted);

  const parent = deleted.tag === HostRoot ? root.containerInfo : getHostParentOf(root, parentFiber);
  const nodes = topLevelHostNodes(deleted);

  for (const node of nodes) {
    removeChild(parent, node);
  }

  ctx.domDirty = true;
  collectPassiveDeletions(ctx, deleted);

  ctx.emit({
    pkg: "react-dom",
    phase: "commit",
    subphase: "mutation",
    fn: "commitDeletionEffects",
    fiber: deleted,
    tone: "dom",
    title: `Delete ${fiberName(deleted)}: removeChild ${nodes.map((node) => describe(node)).join(", ")}`,
    detail:
      "Layout cleanups of the deleted subtree ran first. Its passive cleanups are queued for `flushPassiveEffects`. Then the fiber is detached (`return`, `child`, `alternate` set to null) so it can be garbage collected.",
  });

  deleted.return = null;

  yield;
}

function getHostParentOf(root: FiberRoot, fiber: Fiber): Node {
  if (fiber.tag === HostComponent) {
    return fiber.stateNode as Node;
  }

  if (fiber.tag === HostRoot) {
    return root.containerInfo;
  }

  return getHostParent(root, fiber);
}

function* runUnmountLayoutCleanups(ctx: EngineContext, fiber: Fiber): Work {
  if (fiber.tag === FunctionComponent) {
    yield* commitHookEffectListUnmount(ctx, fiber, HookLayout, "mutation");
  }

  for (let child = fiber.child; child; child = child.sibling) {
    yield* runUnmountLayoutCleanups(ctx, child);
  }
}

function collectPassiveDeletions(ctx: EngineContext, fiber: Fiber): void {
  if (fiber.tag === FunctionComponent) {
    ctx.pendingPassiveDeletions.push(fiber);
  }

  for (let child = fiber.child; child; child = child.sibling) {
    collectPassiveDeletions(ctx, child);
  }
}

// --- Layout ------------------------------------------------------------------------------

function* commitLayoutEffects(ctx: EngineContext, finishedWork: Fiber): Work {
  ctx.emit({
    pkg: "react-reconciler",
    phase: "commit",
    subphase: "layout",
    fn: "commitLayoutEffects",
    title: "Layout: DOM is updated but not painted yet",
    detail:
      "`useLayoutEffect` callbacks run now, children before parents. They can measure the DOM. If they call `setState`, the re-render happens synchronously, before the user sees anything.",
  });

  yield;
  yield* commitLayoutEffectsOnFiber(ctx, finishedWork);
}

function* commitLayoutEffectsOnFiber(ctx: EngineContext, fiber: Fiber): Work {
  if (fiber.subtreeFlags & LayoutMask) {
    for (let child = fiber.child; child; child = child.sibling) {
      yield* commitLayoutEffectsOnFiber(ctx, child);
    }
  }

  if (fiber.tag === FunctionComponent && fiber.flags & Update) {
    yield* commitHookEffectListMount(ctx, fiber, HookLayout | HookHasEffect, "layout");
  }
}

// --- Passive -----------------------------------------------------------------------------

/** ReactFiberWorkLoop.js `flushPassiveEffects`: all cleanups first, then all setups. */
export function* flushPassiveEffects(ctx: EngineContext): Work {
  const finishedWork = ctx.pendingPassiveFinishedWork;

  if (!ctx.rootWithPendingPassiveEffects || !finishedWork) {
    return;
  }

  const deletions = ctx.pendingPassiveDeletions;

  ctx.rootWithPendingPassiveEffects = null;
  ctx.pendingPassiveFinishedWork = null;
  ctx.pendingPassiveDeletions = [];

  const previousContext = ctx.executionContext;

  ctx.executionContext = "passive";

  ctx.emit({
    pkg: "react-reconciler",
    phase: "passive",
    fn: "flushPassiveEffects",
    title: `flushPassiveEffects (${laneName(ctx.pendingPassiveEffectsLanes)} commit)`,
    detail:
      "Two passes over the tree: **every** passive cleanup (`commitPassiveUnmountEffects`) runs before **any** new passive effect (`commitPassiveMountEffects`). So no effect can observe a sibling's stale subscription.",
  });

  yield;

  for (const deleted of deletions) {
    yield* commitHookEffectListUnmount(ctx, deleted, HookPassive, "passive");
  }

  yield* commitPassiveUnmountOnFiber(ctx, finishedWork);
  yield* commitPassiveMountOnFiber(ctx, finishedWork);

  ctx.executionContext = previousContext === "passive" ? "none" : previousContext;
  ctx.pendingPassiveEffectsLanes = 0;
}

function* commitPassiveUnmountOnFiber(ctx: EngineContext, fiber: Fiber): Work {
  if (fiber.subtreeFlags & Passive) {
    for (let child = fiber.child; child; child = child.sibling) {
      yield* commitPassiveUnmountOnFiber(ctx, child);
    }
  }

  if (fiber.tag === FunctionComponent && fiber.flags & Passive) {
    yield* commitHookEffectListUnmount(ctx, fiber, HookPassive | HookHasEffect, "passive");
  }
}

function* commitPassiveMountOnFiber(ctx: EngineContext, fiber: Fiber): Work {
  if (fiber.subtreeFlags & Passive) {
    for (let child = fiber.child; child; child = child.sibling) {
      yield* commitPassiveMountOnFiber(ctx, child);
    }
  }

  if (fiber.tag === FunctionComponent && fiber.flags & Passive) {
    yield* commitHookEffectListMount(ctx, fiber, HookPassive | HookHasEffect, "passive");
  }
}

// --- Effect lists ------------------------------------------------------------------------

function effectList(fiber: Fiber): Effect[] {
  const queue = fiber.updateQueue as FunctionComponentUpdateQueue | null;
  const last = queue?.lastEffect ?? null;
  const effects: Effect[] = [];

  if (!last) {
    return effects;
  }

  let effect = last.next;

  while (effect) {
    effects.push(effect);

    if (effect === last) {
      break;
    }

    effect = effect.next;
  }

  return effects;
}

type EffectStage = "mutation" | "layout" | "passive";

function stagePhase(stage: EffectStage): { phase: "commit" | "passive"; subphase?: string } {
  if (stage === "passive") {
    return { phase: "passive" };
  }

  return { phase: "commit", subphase: stage };
}

function* commitHookEffectListUnmount(
  ctx: EngineContext,
  fiber: Fiber,
  flags: number,
  stage: EffectStage,
): Work {
  for (const effect of effectList(fiber)) {
    const destroy = effect.inst.destroy;

    if ((effect.tag & flags) !== flags || !destroy) {
      continue;
    }

    effect.inst.destroy = null;

    ctx.emit({
      pkg: "react-reconciler",
      ...stagePhase(stage),
      fn:
        stage === "passive" ? "commitHookPassiveUnmountEffects" : "commitHookLayoutUnmountEffects",
      fiber,
      hookIndex: effect.debugHookIndex,
      tone: "effect",
      title: `Cleanup of ${(effect.tag & HookLayout) !== 0 ? "useLayoutEffect" : "useEffect"} #${effect.debugHookIndex} in ${fiberName(fiber)}`,
      detail:
        "The function returned by the previous run of this effect. It lives in `effect.inst.destroy`, an object shared by the old and the new Effect, so it survives across renders.",
    });

    runUserCode(ctx, fiber, destroy);

    yield;
  }
}

function* commitHookEffectListMount(
  ctx: EngineContext,
  fiber: Fiber,
  flags: number,
  stage: EffectStage,
): Work {
  for (const effect of effectList(fiber)) {
    if ((effect.tag & flags) !== flags) {
      continue;
    }

    const isLayout = (effect.tag & HookLayout) !== 0;

    ctx.emit({
      pkg: "react-reconciler",
      ...stagePhase(stage),
      fn: isLayout ? "commitHookLayoutEffects" : "commitHookPassiveMountEffects",
      fiber,
      hookIndex: effect.debugHookIndex,
      tone: "effect",
      title: `Run ${isLayout ? "useLayoutEffect" : "useEffect"} #${effect.debugHookIndex} in ${fiberName(fiber)}`,
      detail: isLayout
        ? "Runs synchronously after the DOM mutation and before paint. The returned cleanup is stored in `effect.inst.destroy`."
        : "Runs after commit. The returned cleanup is stored in `effect.inst.destroy` for the next time the deps change or the component unmounts.",
    });

    const destroy = runUserCode(ctx, fiber, effect.create);

    effect.inst.destroy = typeof destroy === "function" ? (destroy as () => void) : null;

    yield;
  }
}

function runUserCode(ctx: EngineContext, fiber: Fiber, fn: () => unknown): unknown {
  try {
    return fn();
  } catch (error) {
    ctx.emit({
      pkg: "react-reconciler",
      phase: "commit",
      fn: "captureCommitPhaseError",
      fiber,
      tone: "error",
      title: `Error in effect of ${fiberName(fiber)}: ${error instanceof Error ? error.message : String(error)}`,
    });

    return null;
  }
}
