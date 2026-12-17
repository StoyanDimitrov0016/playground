/**
 * Numeric constants copied from React 19's source so that the simulated fibers
 * carry the same values you would see on a real fiber in DevTools.
 * (Exact bit positions can shift between React versions.)
 */

// ReactWorkTags.js
export const FunctionComponent = 0;
export const HostRoot = 3;
export const HostComponent = 5;
export const HostText = 6;

export type WorkTag =
  | typeof FunctionComponent
  | typeof HostRoot
  | typeof HostComponent
  | typeof HostText;

export const WORK_TAG_NAMES: Record<number, string> = {
  [FunctionComponent]: "FunctionComponent",
  [HostRoot]: "HostRoot",
  [HostComponent]: "HostComponent",
  [HostText]: "HostText",
};

// ReactFiberFlags.js
export const NoFlags = 0;
export const Placement = 0b10;
export const Update = 0b100;
export const ChildDeletion = 0b10000;
export const Passive = 0b100000000000;

export const FLAG_NAMES: ReadonlyArray<readonly [number, string]> = [
  [Placement, "Placement"],
  [Update, "Update"],
  [ChildDeletion, "ChildDeletion"],
  [Passive, "Passive"],
];

// ReactHookEffectTags.js
export const HookNoFlags = 0;
export const HookHasEffect = 0b0001;
export const HookLayout = 0b0100;
export const HookPassive = 0b1000;

// ReactFiberLane.js
export const TotalLanes = 31;
export const NoLanes = 0;
export const NoLane = 0;
export const SyncLane = 0b10;
export const InputContinuousLane = 0b1000;
export const DefaultLane = 0b100000;
export const IdleLane = 0b0010000000000000000000000000000;

export type Lane = number;
export type Lanes = number;

export const LANE_NAMES: ReadonlyArray<readonly [number, string]> = [
  [SyncLane, "SyncLane"],
  [InputContinuousLane, "InputContinuousLane"],
  [DefaultLane, "DefaultLane"],
  [IdleLane, "IdleLane"],
];

// Scheduler priorities (scheduler/src/SchedulerPriorities.js)
export const ImmediatePriority = 1;
export const UserBlockingPriority = 2;
export const NormalPriority = 3;
export const IdlePriority = 5;

export const PRIORITY_NAMES: Record<number, string> = {
  [ImmediatePriority]: "ImmediatePriority",
  [UserBlockingPriority]: "UserBlockingPriority",
  [NormalPriority]: "NormalPriority",
  [IdlePriority]: "IdlePriority",
};

export function laneName(lane: Lane): string {
  if (!lane) {
    return "NoLanes";
  }

  const names = LANE_NAMES.filter(([bit]) => (lane & bit) !== 0).map(([, name]) => name);

  if (names.length === 0) {
    return `0b${lane.toString(2)}`;
  }

  return names.join(" | ");
}

export function flagNames(flags: number): string[] {
  return FLAG_NAMES.filter(([bit]) => (flags & bit) !== 0).map(([, name]) => name);
}

export function getHighestPriorityLane(lanes: Lanes): Lane {
  return lanes & -lanes;
}

export function includesSomeLane(a: Lanes, b: Lanes): boolean {
  return (a & b) !== NoLanes;
}

export function isSubsetOfLanes(set: Lanes, subset: Lanes): boolean {
  return (set & subset) === subset;
}

export function removeLanes(set: Lanes, subset: Lanes): Lanes {
  return set & ~subset;
}
