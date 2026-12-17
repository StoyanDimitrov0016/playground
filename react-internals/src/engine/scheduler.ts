import { PRIORITY_NAMES } from "./constants";
import { queueMacrotask, type EngineContext, type Work } from "./context";
import type { SchedulerTask } from "./types";

/**
 * Package: `scheduler`.
 * `unstable_scheduleCallback` keeps a priority queue of tasks and drains it in a
 * MessageChannel callback, i.e. a new macrotask, so the browser can paint in between.
 */
export function scheduleCallback(
  ctx: EngineContext,
  priority: number,
  label: string,
  run: () => Work,
): SchedulerTask {
  const task: SchedulerTask = { id: ctx.nextTaskId, priority, label, cancelled: false };
  const priorityName = PRIORITY_NAMES[priority] ?? String(priority);

  queueMacrotask(ctx, `Scheduler task: ${label}`, "scheduler", function* runSchedulerTask(): Work {
    if (task.cancelled) {
      ctx.emit({
        pkg: "scheduler",
        phase: "schedule",
        fn: "workLoop",
        title: `Task "${label}" was cancelled, skip it`,
      });

      return;
    }

    ctx.emit({
      pkg: "scheduler",
      phase: "schedule",
      fn: "workLoop",
      title: `Scheduler runs "${label}" (${priorityName})`,
      detail:
        "The MessageChannel message arrived. Scheduler pops the highest priority task from its heap and calls it. Between tasks it checks `shouldYield()` (about a 5ms budget) and gives the main thread back to the browser.",
    });

    yield;
    yield* run();
  });

  ctx.emit({
    pkg: "scheduler",
    phase: "schedule",
    fn: "unstable_scheduleCallback",
    title: `scheduleCallback(${priorityName}, ${label})`,
    detail:
      "The task goes into Scheduler's min-heap, sorted by expiration time. A `MessageChannel` message is posted, so the work starts in a **new macrotask**. The current task finishes first, and the browser may paint before it.",
  });

  return task;
}

export function cancelCallback(task: SchedulerTask): void {
  task.cancelled = true;
}
