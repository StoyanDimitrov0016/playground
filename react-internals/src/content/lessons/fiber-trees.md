## Back to the counter

This chapter keeps using the small app from [the Fibers chapter](/fibers#one-app-every-fiber): an `App` with a heading and a `Counter` button.

```jsx
function App() {
  return (
    <main>
      <h1>Hello</h1>
      <Counter label="Clicks" />
    </main>
  );
}

function Counter({ label }) {
  const [count, setCount] = useState(0);

  return (
    <button onClick={() => setCount(count + 1)}>
      {label}: {count}
    </button>
  );
}
```

Last time you opened its nine fibers one at a time. This time, look at how they connect, and in what order React visits them.

## Three pointers, no array

A fiber does not hold an array of children. It holds three single pointers: `child` to its **first** child, `sibling` to the next child of the same parent, and `return` back up to its parent. You will see all three as arrows in the walk below.

`<main>` has two children, but it only points to the first one, `<h1>`. React reaches `Counter` through `<h1>.sibling`, and both of them point back to `<main>` through `return`. The three text fibers under `<button>` form the same kind of chain.

Why not a plain `children` array? With these three pointers React can walk the whole tree in a simple loop, with no recursion and no call stack to unwind. Each pass handles one fiber and then follows exactly one pointer: `child` down, `sibling` across, or `return` up. This is simplified from React's `workLoop`, `performUnitOfWork` and `completeUnitOfWork`:

```js
let workInProgress = rootFiber; // the fiber React handles next

function workLoop() {
  while (workInProgress !== null) {
    performUnitOfWork(workInProgress);
  }
}

function performUnitOfWork(fiber) {
  beginWork(fiber); // render it and create its child fibers
  if (fiber.child !== null) {
    workInProgress = fiber.child; // child: go down
    return;
  }
  completeUnitOfWork(fiber); // no child: this fiber is done
}

function completeUnitOfWork(fiber) {
  while (fiber !== null) {
    completeWork(fiber); // e.g. create its DOM node
    if (fiber.sibling !== null) {
      workInProgress = fiber.sibling; // sibling: go across, begin it next
      return;
    }
    fiber = fiber.return; // return: go up and complete the parent
  }
  workInProgress = null; // back above the root: the walk is over
}
```

Because each step handles one fiber and then returns to the loop, React can stop after any fiber, let the browser do something urgent, and pick up exactly where it left off. That is what makes rendering interruptible.

## The walk: begin on the way down, complete on the way up

Each fiber is visited twice, once by each half of the code above:

- **begin** (`beginWork`) on the way down. For a component, React calls your function. For any fiber, it creates fibers for the children that were returned or written inside it.
- **complete** (`completeWork`) on the way back up, once every child is done. For a DOM tag, React creates the real DOM node and appends its children's nodes, which already exist.

Step through it, or press Play to watch it loop:

<!-- widget:walk text -->

A few things to notice in the walk:

- **`<h1>` is completed before `Counter` even begins.** A fiber is finished as soon as nothing is left below it.
- **Every parent completes after all of its children.** That is why `<button>` can be created with its three Text nodes already inside, and `<main>` with `<h1>` and `<button>` inside.
- **`App` and `Counter` have nothing to build when they complete.** Components have no DOM node of their own; only DOM tags and text do.

## Same type, same place: same fiber

The first render creates every fiber. On the next render, React compares the new elements with the fibers that already exist, one position at a time. This is called **reconciliation**, and its rule is short:

- same `key` and same `type` at that position: the fiber is **reused**, and its state survives;
- anything else: a new fiber is created, and the old one is **deleted**, with all its state.

### What happens to a ternary

Take a component that shows one of two panels:

```jsx
function Settings({ isAdmin }) {
  return <section>{isAdmin ? <AdminPanel /> : <UserPanel />}</section>;
}
```

The ternary is not JSX syntax. It is plain JavaScript, and it runs before React sees anything. The compiler only wraps the tags:

```js
jsx("section", {
  children: isAdmin ? jsx(AdminPanel, {}) : jsx(UserPanel, {}),
});
```

So `children` is never the boolean: it is whichever element the ternary returned, an element whose `type` is either `AdminPanel` or `UserPanel`. Both land in the same place, the first child of `<section>`.

When `isAdmin` flips from `true` to `false`:

1. **Render.** React compares the new element with the existing child fiber. The keys match (both are `null`) but the types do not, so it calls `deleteChild`: the old `AdminPanel` fiber is added to `<section>`'s `deletions` list, and `<section>` gets the `ChildDeletion` flag. A brand-new fiber is created for `UserPanel`.
2. **Commit.** React runs the cleanups of every effect inside `AdminPanel`, removes its DOM nodes, and inserts the ones for `UserPanel`.
3. **After commit.** React detaches the deleted fibers: `detachFiberAfterEffects` sets their `alternate`, `child`, `sibling`, `return`, `stateNode`, props, state and update queue to `null`. Nothing points to that subtree any more, so the JavaScript engine frees it, both copies included.

Flip `isAdmin` back to `true` and `AdminPanel` starts from nothing: a new fiber, `useState` back at its initial value, effects set up again, new DOM nodes. The panel does not remember that it was there before.

The same rule explains a few common patterns:

```jsx
// && works the same way: `false` leaves an empty slot, and the old fiber is deleted
{isAdmin && <AdminPanel />}

// Same type in both branches: the fiber, and its state, survive the switch
{isAdmin ? <Panel role="admin" /> : <Panel role="user" />}

// A different key forces a new fiber even for the same type: a fresh start on purpose
<Panel key={role} role={role} />

// A key lets each Row keep its fiber when the list is reordered
{items.map((item) => <Row key={item.id} item={item} />)}
```

### Keeping a hidden subtree: `<Activity>`

Sometimes deleting is the wrong choice, for example with tabs that should keep what you typed. React 19.2 added `<Activity>` for that:

```jsx
<section>
  <Activity mode={isAdmin ? "visible" : "hidden"}>
    <AdminPanel />
  </Activity>
  <Activity mode={isAdmin ? "hidden" : "visible"}>
    <UserPanel />
  </Activity>
</section>
```

The prop is `mode="hidden"`, not `hidden`: React logs an error if you pass `hidden`. `<Activity>` gets a fiber of its own, an **ActivityComponent** (tag 31), wrapping an **OffscreenComponent** fiber (tag 22). Now both panels always sit in their own place, so neither is ever deleted. When one is hidden:

- its fibers and their state stay in memory;
- its DOM nodes stay on the page, with `display: none`;
- the cleanups of its effects run, as if it unmounted, and the effects set up again when it is shown;
- updates inside it are rendered at the lowest priority, after everything visible.

The price is memory: a hidden subtree keeps all of its fibers and DOM nodes.

## Two trees, one pointer

React never edits the tree that is on screen while it works. It keeps **two** versions of each fiber, linked through `alternate`:

- **current**: what is on screen now;
- **work-in-progress**: the draft React builds during render.

Why two? Rendering can stop halfway, as you saw above, and it can be thrown away if something more urgent comes in. If React edited the tree on screen directly, a stopped render would leave the page half old and half new. With a separate draft, the screen only ever shows a finished tree.

The draft does not allocate new fibers every time. `createWorkInProgress` reuses the `alternate` object from the previous render and overwrites its fields. Step through it:

<!-- widget:double-buffer text -->

When the draft is finished, the commit phase applies the DOM changes and then flips a single pointer, `root.current = finishedWork`. The draft becomes the screen, and the old screen becomes the spare that the next render will reuse. Game engines call this **double buffering**.

So the tree that was on screen is not thrown away after a commit: it becomes the spare, and the next render overwrites it. Only deleted fibers, like the `AdminPanel` above, are detached and freed.

This is also why, in the last chapter, only the HostRoot had an `alternate` after the first render. On the first render every fiber is new, so there is nothing to pair it with. The second render creates the twins, and from then on each pair takes turns being the draft and the screen.

> **Remember:** fibers form a tree through `child`, `sibling` and `return`. React walks it in a loop, beginning each fiber on the way down and completing it on the way up. A fiber survives a render only if the same type sits in the same place, and every change is built in a draft tree that replaces the screen in one assignment.

In the [lab](/lab?scenario=keys) you can watch both trees change as you reorder a list.
