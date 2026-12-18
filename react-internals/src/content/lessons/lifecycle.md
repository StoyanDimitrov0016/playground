## Three moments in a component's life

The Trees chapter ended with React deciding, for every position in the tree, whether to create a fiber, reuse it or delete it. Seen from the component, those three outcomes have names:

- **mount**: React creates its fiber and puts its DOM on the page for the first time;
- **update**: React reuses its fiber and renders it again, because its state, its props or a context it reads changed;
- **unmount**: React deletes its fiber and removes its DOM.

Class components get a method for each moment, and for the steps in between. Function components get the same moments through effects. Both are hooks into one machine: the render phase and the commit phase you already know. Each method runs in one of them, and that tells you what it may do.

## Watch them happen

Here is a class component, a function component and an error boundary around them, running in their own root of real React 19. Mount them, update the prop, unmount them, or make the class throw:

<!-- widget:lifecycle text -->

A few things to notice in the log:

- Every **render** entry comes before every **commit** entry. React first renders the whole tree, then commits it in one go.
- On **update**, `shouldComponentUpdate` and `render` run first, and `getSnapshotBeforeUpdate` runs in the commit phase, just before the DOM changes.
- Each effect cleanup logs the **old** label. A cleanup belongs to the render that created it, so it sees that render's props.
- `useEffect` runs **after paint**, later than everything else.
- After **Throw an error**, the broken render appears twice. React retries a failed render once before it gives up, in case the error was a fluke. Then `getDerivedStateFromError` switches the boundary to its fallback during render, the children unmount, and `componentDidCatch` runs in the commit.

## The class methods, in order

| Moment | Render phase (may run again, must be pure) | Commit phase (runs once, may touch the DOM) |
| --- | --- | --- |
| mount | `constructor`, `static getDerivedStateFromProps`, `render` | `componentDidMount` |
| update | `static getDerivedStateFromProps`, `shouldComponentUpdate`, `render` | `getSnapshotBeforeUpdate`, then `componentDidUpdate` |
| unmount | (none) | `componentWillUnmount` |
| error below | `static getDerivedStateFromError` | `componentDidCatch` |

What each one is for:

- **`constructor(props)`**: set the first `this.state`. It runs once per fiber.
- **`static getDerivedStateFromProps(props, state)`**: return a state change based on the new props, or `null`. It is `static` on purpose: without `this`, it cannot cause side effects.
- **`shouldComponentUpdate(nextProps, nextState)`**: return `false` to skip this render and keep the old output. This is the class version of `memo`. If it returns `false`, `render` and `componentDidUpdate` do not run.
- **`render()`**: return the elements. Only reads `this.props` and `this.state`.
- **`getSnapshotBeforeUpdate(prevProps, prevState)`**: read something from the DOM **before** React changes it, such as a scroll position. Whatever it returns is passed to `componentDidUpdate`.
- **`componentDidMount()`** and **`componentDidUpdate(prevProps, prevState, snapshot)`**: the DOM is now up to date. Measure it, subscribe to something, or start a request.
- **`componentWillUnmount()`**: undo what `componentDidMount` started.
- **`static getDerivedStateFromError(error)`** and **`componentDidCatch(error, info)`**: a component with either one is an **error boundary**. The first returns state that switches to a fallback, the second logs the error.

### Why the render-phase ones must be pure

The render phase can be paused, thrown away and started again, as the Trees chapter showed. A method in the render phase may therefore run more than once for a single update, or run for an update that never reaches the screen. In development, `<StrictMode>` calls them twice on purpose, to catch the ones with side effects. It also mounts every new component, unmounts it, and mounts it again, to check that each cleanup really undoes its setup. Turn on the StrictMode switch in the demo above and mount again to see both.

That is also what happened to three old methods: `componentWillMount`, `componentWillReceiveProps` and `componentWillUpdate`. They run in the render phase, but people used them for side effects, like subscriptions and requests, which then ran twice or leaked. They were renamed with an `UNSAFE_` prefix, and `getDerivedStateFromProps` and `getSnapshotBeforeUpdate` were added as safe replacements.

## The same moments with hooks

Function components have no methods; they have effects. The usual mapping:

| Class | Hooks |
| --- | --- |
| `constructor` | `useState(initial)` / `useRef` |
| `componentDidMount` | `useEffect(fn, [])` or `useLayoutEffect(fn, [])` |
| `componentDidUpdate` | `useEffect(fn, [deps])`: runs after mount and after every change of `deps` |
| `componentWillUnmount` | the function an effect returns, its **cleanup** |
| `shouldComponentUpdate` | wrap the component in `memo` |
| `getDerivedStateFromProps` | compute the value during render, or set state while rendering |
| `getSnapshotBeforeUpdate` | (no hook) |
| `getDerivedStateFromError`, `componentDidCatch` | (no hook: error boundaries are still classes) |

The mapping is not exact, and the difference matters. A class has one `componentDidUpdate` for all changes; a function has one effect per concern, each with its own dependencies. And an effect's cleanup does not only run on unmount: it runs **before the effect runs again**, so each run undoes the previous one.

```jsx
useEffect(() => {
  const connection = connect(roomId); // runs after mount, and after roomId changes
  return () => connection.close();    // runs before the next connect, and on unmount
}, [roomId]);
```

### Layout effects versus effects

`useLayoutEffect` runs at the same moment as `componentDidMount` and `componentDidUpdate`: inside the commit, after the DOM changed, **before** the browser paints. Use it when you must measure or fix the DOM before the user sees it.

`useEffect` runs **after** the browser has painted, scheduled as a separate task. That keeps slow work, like subscriptions or logging, from delaying the first frame. It is the right default.

## Where React calls them

All of the commit-phase calls live in `react-reconciler`, in three passes over the finished tree, plus one later pass:

1. **Before mutation**: `getSnapshotBeforeUpdate`. The DOM is still the old one.
2. **Mutation**: React inserts, updates and removes DOM nodes. While it removes a subtree, it calls `componentWillUnmount` and the layout-effect cleanups of every component in it, and detaches refs.
3. **Layout**: `root.current` now points to the new tree. React calls `componentDidMount`, `componentDidUpdate`, the `useLayoutEffect` functions, and attaches refs.
4. **Passive**, after paint: all `useEffect` cleanups first, then all `useEffect` functions.

React does not visit every fiber to find these. During render, each fiber that needs one gets a bit in `fiber.flags`, such as `Update`, `Snapshot` or `Passive`, and the commit only walks into the subtrees that have them. For function components, the effects themselves wait in `fiber.updateQueue`, as a circular list, the same shape the Dispatcher chapter uses for updates.

Inside each pass, children come before their parents, in the same order the work loop completed them. That is why a parent's `componentDidMount` can rely on its children's DOM being ready.

> **Remember:** mount, update and unmount are moments of one render-then-commit cycle. Render-phase methods must be pure because they may run again; commit-phase methods and effects run once, after the DOM is ready, and each cleanup undoes the run before it.

In the [lab](/lab) you can step into the commit and see the layout and passive passes on their own.

Classes keep their state on the instance, which lives across updates. A function component has no instance, so the next chapter asks where its state lives, and how React tells a mount from an update when it calls your hooks.
