import { flagNames, HostRoot, type FiberSnapshot } from "~/engine";

import { EffectList } from "./effect-list";
import { FiberLink } from "./fiber-link";
import { HookList } from "./hook-list";
import { InspectorSection } from "./inspector-section";
import { LaneBits } from "./lane-bits";

export interface FiberInspectorProps {
  fiber: FiberSnapshot;
  fibers: Record<number, FiberSnapshot>;
  focusHookIndex: number | null;
  kindIsInferred: boolean;
  onSelect: (id: number) => void;
}

export function FiberInspector({
  fiber,
  fibers,
  focusHookIndex,
  kindIsInferred,
  onSelect,
}: FiberInspectorProps) {
  const lookup = (id: number | null): FiberSnapshot | null => (!id ? null : (fibers[id] ?? null));
  const isRoot = fiber.tag === HostRoot;
  const flags = flagNames(fiber.flags);
  const subtreeFlags = flagNames(fiber.subtreeFlags);

  return (
    <div className="flex flex-col gap-4">
      <header>
        <div className="flex items-baseline gap-2">
          <h3 className="text-ink font-mono text-base">{fiber.name}</h3>
          <span className="text-faint font-mono text-xs">#{fiber.id}</span>
        </div>
        <p className="text-muted-foreground mt-0.5 font-mono text-[11px]">
          tag {fiber.tag} = {fiber.tagName}
          {fiber.key ? ` · key "${fiber.key}"` : ""} · index {fiber.index}
        </p>
      </header>

      <InspectorSection title="Tree pointers" field="return · child · sibling · alternate">
        <dl className="grid grid-cols-[max-content_minmax(0,1fr)] items-center gap-x-3 gap-y-1 font-mono text-[11px]">
          <dt className="text-faint">return</dt>
          <dd>
            <FiberLink fiber={lookup(fiber.returnId)} onSelect={onSelect} />
          </dd>
          <dt className="text-faint">child</dt>
          <dd>
            <FiberLink fiber={lookup(fiber.childId)} onSelect={onSelect} />
          </dd>
          <dt className="text-faint">sibling</dt>
          <dd>
            <FiberLink fiber={lookup(fiber.siblingId)} onSelect={onSelect} />
          </dd>
          <dt className="text-faint">alternate</dt>
          <dd>
            <FiberLink fiber={lookup(fiber.alternateId)} onSelect={onSelect} />
          </dd>
        </dl>
      </InspectorSection>

      <InspectorSection title="Props" field="pendingProps → memoizedProps">
        <dl className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-3 gap-y-1 font-mono text-[11px]">
          <dt className="text-faint">pendingProps</dt>
          <dd className="text-ink break-all">{fiber.pendingProps}</dd>
          <dt className="text-faint">memoizedProps</dt>
          <dd className="text-muted-foreground break-all">{fiber.memoizedProps ?? "null"}</dd>
        </dl>
        <p className="text-faint text-[11px]">
          {fiber.propsChanged
            ? "Different objects: this fiber received new props (compared by identity, not content)."
            : "Same object: nothing new from the parent."}
        </p>
      </InspectorSection>

      {isRoot ? (
        <InspectorSection title="Root state" field="memoizedState = { element }">
          <p className="text-ink font-mono text-[11px]">element: {fiber.rootState}</p>
          {fiber.rootPending.length > 0 ? (
            <p className="text-pkg-scheduler font-mono text-[11px]">
              pending root.render: {fiber.rootPending.join(", ")}
            </p>
          ) : null}
        </InspectorSection>
      ) : (
        <InspectorSection title="Hooks" field="memoizedState (linked list)">
          <HookList
            hooks={fiber.hooks}
            focusIndex={focusHookIndex}
            kindIsInferred={kindIsInferred}
          />
        </InspectorSection>
      )}

      {fiber.effects.length > 0 ? (
        <InspectorSection title="Effects" field="updateQueue.lastEffect">
          <EffectList effects={fiber.effects} />
        </InspectorSection>
      ) : null}

      <InspectorSection title="Work & priority" field="flags · lanes">
        <div className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-2 gap-y-1">
          <FlagRow label="flags" names={flags} />
          <FlagRow label="subtreeFlags" names={subtreeFlags} />
          <LaneBits label="lanes" lanes={fiber.lanes} />
          <LaneBits label="childLanes" lanes={fiber.childLanes} />
        </div>
      </InspectorSection>

      <InspectorSection title="Host node" field="stateNode">
        <p className="text-pkg-dom font-mono text-[11px]">{fiber.stateNode ?? "null"}</p>
      </InspectorSection>
    </div>
  );
}

interface FlagRowProps {
  label: string;
  names: string[];
}

function FlagRow({ label, names }: FlagRowProps) {
  return (
    <div className="col-span-2 grid grid-cols-subgrid items-center font-mono text-[11px]">
      <span className="text-faint">{label}</span>
      <span className="flex flex-wrap gap-1">
        {names.length === 0 ? <span className="text-faint">NoFlags</span> : null}
        {names.map((name) => (
          <span key={name} className="bg-pkg-reconciler/15 text-pkg-reconciler rounded-sm px-1.5">
            {name}
          </span>
        ))}
      </span>
    </div>
  );
}
