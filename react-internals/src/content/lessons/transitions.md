## Not every update is urgent

Typing a letter into a search box causes two updates: the letter has to appear in the box, and the results below it have to change. The first one has to feel instant. The second one can arrive a moment later, and nobody minds.

React cannot tell them apart unless you say so. Below, every keystroke updates a list that takes about 180 ms to render. Type in each mode and compare the bars:

<!-- widget:typing-lag text -->

What to notice:

- **With a plain `setQuery`, every keystroke waits for the whole list.** The letter and the list are rendered together, in one go, so the letter appears only when the list is done.
- **With `startTransition`, the letter appears at once** and the list catches up afterwards, dimmed while `isPending` is true. Type fast and the list skips the queries in between.

The list did not get faster. React rendered it differently, because its update carried a different **lane**. To see where a lane comes from, start where every update starts: an event.

## From a click to an update

React does not attach your `onClick` to the `<button>`. When you call `createRoot(container)`, React adds a single listener for each event type to the container element, and does everything else itself: it finds which component was hit, collects the handlers, and calls them. Follow one click through it:

<!-- widget:event-path -->

The steps, in short:

1. **Catch it at the root.** The native event bubbles up the DOM to the container, where React's listener for `"click"` runs. Before anything else, it sets the **update priority** for the event: `2` for a discrete event like a click.
2. **Find the fiber.** Every DOM node React creates carries its fiber under a key like `__reactFiber$x8k2`, and its current props under `__reactProps$x8k2`. So `event.target` leads straight to a fiber.
3. **Collect and call the handlers.** From that fiber, React follows `return` pointers to the root and picks up the `onClick` prop of every DOM element on the way. Bubbling, in React, is this walk over fibers, not the browser's.
4. **The update takes its lane from the event.** `setCount` asks `requestUpdateLane`, which returns the priority the listener set in step 1.

That last point matters most: **lanes belong to updates, not to components.** The same `Counter` gets `SyncLane` when a click updates it, `DefaultLane` when a timer does, and a transition lane when the update runs inside `startTransition`.

## A lane is one bit

A lane is a single bit in a 31-bit number, and lower bits are more urgent. Because each lane is a bit, a set of lanes is just the bits OR-ed together: `root.pendingLanes` can hold `SyncLane | TransitionLane1` at once, and "the most urgent pending lane" is the lowest bit set (`lanes & -lanes`).

Which lane an update gets depends on where it was made:

<!-- widget:lane-picker -->

The rule behind the table is short:

```js
// simplified from requestUpdateLane and resolveUpdatePriority
function requestUpdateLane(fiber) {
  if (ReactSharedInternals.T !== null) {
    return requestTransitionLane(); // inside startTransition: 256, 512, ...
  }
  if (ReactDOMSharedInternals.p !== 0) {
    return ReactDOMSharedInternals.p; // set by React's event listener: 2 or 8
  }
  if (window.event !== undefined) {
    return getEventPriority(window.event.type); // a native listener you added yourself
  }
  return DefaultLane; // 32: a timer, a fetch callback, anything outside an event
}
```

React's event listener decides the priority by event type (`getEventPriority`). Events that happen once per user action are **discrete**: click, keydown, input, focus. They get `SyncLane`, because a missed or late one feels broken. Events that fire many times in a row are **continuous**: mousemove, scroll, wheel, pointermove. They get `InputContinuousLane`, one step lower, so a flood of them cannot starve a click.

`startTransition` does nothing more than set `ReactSharedInternals.T` while your callback runs. Every `setState` inside it sees that and takes a transition lane. So in the search box, one keystroke makes two updates in two lanes: `setText` in `SyncLane`, and `setQuery` in a transition lane.

## Urgent lanes render in one go, transitions in slices

When React starts a render, it looks at the lanes it is rendering (`performWorkOnRoot`). If any of them is in the urgent group (`SyncLane` through `DefaultLane`), it uses the loop that never stops. If they are all transitions, it uses the loop that checks the clock after every fiber:

```js
function workLoopSync() {
  while (workInProgress !== null) {
    performUnitOfWork(workInProgress);
  }
}

function workLoopConcurrentByScheduler() {
  while (workInProgress !== null && !shouldYield()) {
    performUnitOfWork(workInProgress);
  }
}
```

The only difference is `shouldYield()`. The Scheduler gives React 5 ms at a time. When they are used up, the loop stops after the current fiber and returns the main thread to the browser, which can paint and handle input. Later a new Scheduler task picks up at the same fiber, because `workInProgress` still points at it. This is what the Trees chapter promised: the walk handles one fiber at a time, so it can stop between any two.

Step through one keystroke, then switch to the second scenario, where you type again while the list is still being built:

<!-- widget:slice-timeline -->

## An urgent update cuts in

In the second scenario, the new keystroke lands in a gap between two slices. Its `setText` is in `SyncLane`, and React always renders the most urgent pending lane first. But the draft in progress was built for the transition lane, so it cannot be reused for a different set of lanes:

```js
// renderRootSync and renderRootConcurrent both start like this
if (workInProgressRoot !== root || workInProgressRootRenderLanes !== lanes) {
  prepareFreshStack(root, lanes); // drop the draft, start again from the root
}
```

React throws the half-built list away, renders and commits the keystroke, then starts the transition over from the root, with both queued `setQuery` updates applied. The list goes straight to `"ab"` and never shows `"a"`.

Nothing on screen ever showed the half-finished list. That is the double buffer from the Trees chapter at work: unfinished work lives in work-in-progress fibers, so throwing it away costs nothing but the time already spent.

## isPending is an update of its own

`useTransition` returns `isPending` next to `startTransition`. It is ordinary hook state, set twice, in two different lanes:

```js
// simplified from startTransition in react-dom
function startTransition(callback) {
  setIsPendingOptimistic(true); // shows in the current, urgent render

  ReactSharedInternals.T = {}; // what requestUpdateLane checks
  callback(); // your setState calls take a transition lane
  setIsPending(false); // in the same transition lane
  ReactSharedInternals.T = null;
}
```

So `isPending` turns true right away, and turns false in the same commit that shows the new list: the `false` rides in the transition.

## useDeferredValue: the same split, starting from a value

Sometimes you do not own the `setState` call, only the value it produces. `useDeferredValue(query)` gives you the same split:

- During an urgent render, it returns the **previous** value, so the slow part renders with what it had, and `memo` can skip it. It also asks for a deferred lane (`requestDeferredLane`, bits 18 to 21) for another render.
- In that second render, it returns the new value, and the slow part renders in slices, like a transition.

## What transitions do not do

- **They do not make rendering faster.** The list still takes 180 ms of work. It is split up, and parts of it may be thrown away.
- **They are not for the text box itself.** An input's value must update urgently, or the typed letter would wait too. That is why the search box keeps `text` and `query` as two pieces of state.
- **They do not delay a render.** A transition starts as soon as nothing more urgent is waiting. It only gives way to work in more urgent lanes.

**Remember:** React catches every event with one listener on the root, finds the fiber from the DOM node, and sets a priority from the event type. Each update takes its lane from that priority, or a transition lane inside `startTransition`. Urgent lanes render in one go; transition lanes render in 5 ms slices. An urgent update arriving mid-transition throws the draft away, commits first, and lets the transition start over with the latest state.
