export interface Scenario {
  id: string;
  title: string;
  teaches: string;
  tryThis: string;
  source: string;
}

const batching = `import { useState, useEffect, useLayoutEffect } from "react";

function Counter({ label }) {
  const [count, setCount] = useState(0);
  const [step, setStep] = useState(1);

  useLayoutEffect(() => {
    log("layout effect, count =", count);

    return () => log("layout cleanup, count was", count);
  }, [count]);

  useEffect(() => {
    log("passive effect, count =", count);

    return () => log("passive cleanup, count was", count);
  }, [count]);

  function handleClick() {
    setCount((c) => c + step);
    setCount((c) => c + step);
    setStep(2);
  }

  return (
    <div className="card">
      <p>{label}: {count} (step {step})</p>
      <button onClick={handleClick}>Add twice</button>
    </div>
  );
}

function Static() {
  return <footer>I never re-render</footer>;
}

export default function App() {
  return (
    <main>
      <Counter label="Count" />
      <Static />
    </main>
  );
}
`;

const bailout = `import { useState } from "react";

export default function App() {
  const [value, setValue] = useState("a");

  return (
    <main>
      <p>{value}</p>
      <button onClick={() => setValue("a")}>Set "a" (same)</button>
      <button onClick={() => setValue("b")}>Set "b"</button>
      <Child />
    </main>
  );
}

function Child() {
  return <footer>Child</footer>;
}
`;

const lanes = `import { useState } from "react";

// 1. Pause playback. Click "Slow (timer)".
// 2. Step until the event loop shows "Scheduler task" queued.
// 3. Click "Urgent (+1)". The click jumps ahead with SyncLane and the
//    DefaultLane update is SKIPPED in that render, then rendered after.
export default function App() {
  const [count, setCount] = useState(0);

  function slow() {
    setTimeout(() => setCount((c) => c + 10));
  }

  return (
    <main>
      <p>{count}</p>
      <button onClick={slow}>Slow (timer)</button>
      <button onClick={() => setCount((c) => c + 1)}>Urgent (+1)</button>
    </main>
  );
}
`;

const keys = `import { useState } from "react";

export default function App() {
  const [items, setItems] = useState(["A", "B", "C"]);

  return (
    <main>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <button onClick={() => setItems([...items].reverse())}>Reverse</button>
      <button onClick={() => setItems(items.slice(1))}>Remove first</button>
      <button onClick={() => setItems([...items, String.fromCharCode(65 + items.length)])}>
        Add
      </button>
    </main>
  );
}
`;

const conditionalHook = `import { useState, useEffect } from "react";

export default function App() {
  const [on, setOn] = useState(false);

  if (on) {
    // Breaks the Rules of Hooks: the list changes length between renders.
    const [extra] = useState("surprise");
    log("extra state:", extra);
  }

  useEffect(() => {
    log("effect, on =", on);
  }, [on]);

  return (
    <main>
      <p>on = {String(on)}</p>
      <button onClick={() => setOn(true)}>Turn on (breaks hooks)</button>
    </main>
  );
}
`;

const lifecycle = `import { useState, useEffect, useLayoutEffect, useRef } from "react";

function Clock() {
  const mounted = useRef(0);

  useLayoutEffect(() => {
    log("Clock layout: mounted");

    return () => log("Clock layout cleanup");
  }, []);

  useEffect(() => {
    log("Clock passive: subscribe");

    return () => log("Clock passive cleanup: unsubscribe");
  }, []);

  return <time>tick</time>;
}

export default function App() {
  const [show, setShow] = useState(true);

  return (
    <main>
      {show ? <Clock /> : <p>No clock</p>}
      <button onClick={() => setShow(!show)}>Toggle clock</button>
    </main>
  );
}
`;

const renderPhaseUpdate = `import { useState } from "react";

// Trend remembers the previous count and updates its own state
// while rendering. React runs it again at once, with a different
// dispatcher, before moving on.
function Trend({ count }) {
  const [previous, setPrevious] = useState(count);
  const [trend, setTrend] = useState("steady");

  if (previous !== count) {
    log("Trend: count changed, set state during render");
    setPrevious(count);
    setTrend(count > previous ? "going up" : "going down");
  }

  return <p>{count} is {trend}</p>;
}

export default function App() {
  const [count, setCount] = useState(0);

  return (
    <main>
      <Trend count={count} />
      <button onClick={() => setCount(count + 1)}>Up</button>
      <button onClick={() => setCount(count - 1)}>Down</button>
    </main>
  );
}
`;

export const SCENARIOS: Scenario[] = [
  {
    id: "batching",
    title: "Batching & effects",
    teaches: "Three setState calls become one render. Layout vs passive effects and cleanups.",
    tryThis: "Click “Add twice” in your app, then press Next.",
    source: batching,
  },
  {
    id: "bailout",
    title: "Bailouts",
    teaches: "Eager bailout in setState, render-then-bailout, and skipped subtrees.",
    tryThis: 'Click “Set "a" (same)” and press Next. Then click “Set "b"” twice.',
    source: bailout,
  },
  {
    id: "lanes",
    title: "Lanes & priority",
    teaches:
      "SyncLane (click) vs DefaultLane (timer). Lower-priority updates get skipped and rebased.",
    tryThis: "Open the Code tab: the comment at the top has three steps.",
    source: lanes,
  },
  {
    id: "keys",
    title: "Keys & reconciliation",
    teaches: "Reuse, Placement (moves), and ChildDeletion while diffing a keyed list.",
    tryThis: "Click “Reverse”, then press Next and watch which boxes move.",
    source: keys,
  },
  {
    id: "conditional-hook",
    title: "Breaking hook order",
    teaches: "Why hooks are matched by call order, and what a conditional hook does to the list.",
    tryThis: "Click the button and press Next until React complains.",
    source: conditionalHook,
  },
  {
    id: "render-phase-update",
    title: "setState during render",
    teaches: "A component updates its own state while rendering: HooksDispatcherOnRerender.",
    tryThis: "Click “Up”, then press Next and watch the dispatcher change.",
    source: renderPhaseUpdate,
  },
  {
    id: "lifecycle",
    title: "Mount & unmount",
    teaches: "Deletion, layout cleanups in mutation, passive cleanups later.",
    tryThis: "Click “Toggle clock”, then press Next to see the cleanups.",
    source: lifecycle,
  },
];

export const DEFAULT_SCENARIO_ID = "batching";

export function findScenario(id: string): Scenario {
  const scenario = SCENARIOS.find((item) => item.id === id) ?? SCENARIOS[0];

  if (!scenario) {
    throw new Error("No scenarios defined.");
  }

  return scenario;
}
