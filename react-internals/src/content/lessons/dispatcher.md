Last chapter ended with a list of hook objects on the fiber and a cursor that walks it. Two questions were left open: how does a call to `useState` reach that code, and what does `setState` actually do? This chapter answers both.

## `useState` is not in the react package

Start with the first one. You import `useState` from the `react` package, but `react` contains no hook logic. The real implementation lives in the renderer, inside `react-dom`. The two packages meet through one shared object, `ReactSharedInternals`, that `react` creates and the renderer writes into:

```js
// In the react package: useState only forwards the call.
export function useState(initialState) {
  const dispatcher = ReactSharedInternals.H;
  return dispatcher.useState(initialState);
}
```

`H` holds the current **dispatcher**: an object with one function per hook, `{ useState, useEffect, useRef, … }`. React has several dispatchers with the same functions but different behavior, and it swaps in the right one for the moment. This is the **strategy pattern**: same interface, implementation chosen at run time.

- **HooksDispatcherOnMount**, for a component's first render. Each hook call **creates** a new hook object and adds it to the end of the list.
- **HooksDispatcherOnUpdate**, for every later render. Each hook call **takes the next** object from the existing list and applies its queued updates.
- **HooksDispatcherOnRerender**, for when your component calls `setState` while it is rendering.
- **ContextOnlyDispatcher**, installed whenever no component is rendering. Its hooks throw "Invalid hook call". That is the error you get when you call a hook outside a component.

The reconciler installs a dispatcher right before calling your component and removes it right after. In simplified form:

```js
function renderWithHooks(current, workInProgress, Component, props) {
  currentlyRenderingFiber = workInProgress; // the fiber whose list the hooks will use

  ReactSharedInternals.H =
    current === null ? HooksDispatcherOnMount : HooksDispatcherOnUpdate;

  const children = Component(props); // your hooks run in here

  ReactSharedInternals.H = ContextOnlyDispatcher; // hooks outside a render now throw
  currentlyRenderingFiber = null;

  return children;
}
```

`current === null` means "this component has no fiber on screen yet", so this is its first render.

Follow `Counter` through its life and watch `H` change. Pick a moment:

<!-- widget:dispatcher-timeline text -->

The lab shows the same line at every step, just under the phase. The [setState during render](/lab?scenario=render-phase-update) scenario is the one place you will see `HooksDispatcherOnRerender`: a component that updates its own state while rendering is called again at once, before React moves on to its children.

This shared object also explains a classic error. If an app accidentally loads **two copies** of React, your component imports `useState` from one copy, while react-dom installs its dispatcher in the other copy's `ReactSharedInternals`. The copy your component uses never gets a dispatcher, and every hook throws "Invalid hook call".

The object's name is a warning in itself. Before React 19 it was exported as `__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED`. React 19 renamed it to `__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE`, and `H` used to be called `ReactCurrentDispatcher.current`.

## Updates wait in a circular list

`setCount(1)` does not change the state right away. It creates an **update** object and puts it in that hook's `queue`. The new value is worked out during the next render, when the hook reaches its object again.

`queue.pending` is a second linked list, with a twist: it is **circular**. The last update's `next` points back to the first one, and `pending` points at the **last** update. One pointer gives React both ends: the newest update is `pending`, the oldest is `pending.next`. Adding an update and finding the start are both a single step.

Here is `Counter` after `setCount((c) => c + 1)` was called twice in one click:

<!-- widget:hook-list text -->

During the next render, `useState` starts at `pending.next`, applies each update to `baseState` in order, and stores the result in `memoizedState`: `0`, then `1`, then `2`.

## How `setState` finds its way back

`setState` has no idea where it was written either. It was created during the first render with its fiber and its queue already attached:

```js
const dispatch = dispatchSetState.bind(null, currentlyRenderingFiber, queue);
```

Calling it adds an update to that queue, marks the fiber and its parents as having pending work, and asks React to schedule a render. That is why `setCount` keeps working from an event handler long after `Counter` returned: it holds the fiber, not the function.

## One click, start to finish

Here is the whole path of `setCount((c) => c + 1)` in the Counter from the last chapter, which shows `0`:

1. **The click.** Your handler calls `setCount`, which is `dispatchSetState` with Counter's fiber and queue already bound.
2. **Queue the update.** An update object `{ action: (c) => c + 1, next }` joins the circle in `queue.pending`. The state is still `0`.
3. **Mark and schedule.** The fiber, and every parent up to the root, is marked as having work, and the scheduler is asked for a render.
4. **Render.** The work loop reaches Counter and calls `renderWithHooks`. Counter already has a fiber on screen, so `H` becomes **HooksDispatcherOnUpdate**.
5. **`useState` runs again.** It forwards to the update dispatcher, which moves the cursor to hook object #0, walks the circle from `pending.next`, applies `(c) => c + 1` to `0`, and stores `1` in `memoizedState`.
6. **Your component sees `1`.** `useState` returns `[1, setCount]`. The very same `setCount` function as before, because the queue keeps it.
7. **Clean up.** After Counter returns, `H` goes back to **ContextOnlyDispatcher**, and the commit phase writes `1` into the button's text.

Every step uses something from this chapter or the last: the dispatcher picks the behavior, the cursor finds the object, and the queue carries the update from the click to the render.

> **Remember:** the `react` package only forwards hook calls. The renderer plugs in a dispatcher for each moment (first render, later renders, outside a render), and `setState` carries its fiber and queue with it, so an update always finds its way back.

DevTools shows hook names by calling your component once more with a special recording dispatcher, then matching the calls to the list by position too.
