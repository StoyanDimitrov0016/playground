## Elements are thrown away, fibers stay

Every render makes new elements, and React drops the old ones. But React has to remember things between renders: the value in your `useState`, the DOM node it created, the effects it still has to clean up. Elements cannot hold any of that, because they are rebuilt every time.

So for each element in the tree, React keeps a long-lived object called a **fiber**: React's record of one component, tag or piece of text. Elements describe what you want; fibers are where React keeps track of what it has. Here is a trimmed-down fiber:

```js
const exampleFiber = {
  tag: 0,                 // what kind of fiber (full list below)
  type: Counter,          // your function, a tag name, or null
  key: null,              // copied from the element

  return: parentFiber,    // the parent fiber
  child: firstChildFiber, // the first child only
  sibling: nextFiber,     // the next child of the same parent
  index: 0,               // position among its siblings

  pendingProps: {...},    // props for the render in progress
  memoizedProps: {...},   // props from the last finished render
  memoizedState: hook1,   // for components: the first hook (next chapter)
  updateQueue: null,      // work waiting for this fiber, such as effects
  stateNode: null,        // for DOM tags: the real DOM node

  flags: 0,               // commit jobs: insert, update, delete…
  lanes: 0,               // pending updates, as priority bits
  alternate: otherFiber,  // its twin in the other tree
}
```

## Every kind of fiber has a tag

The first field, `tag`, is a number that says what kind of thing the fiber stands for. React picks it from the element's `type` when it creates the fiber, and from then on every part of React switches on it: render calls your function only for component tags, commit touches the DOM only for host tags, and so on.

Here is the full list in React 19, written as one lookup object. React itself declares each tag as its own constant, and names their type `WorkTag`:

```js
const WORK_TAGS = {
  FunctionComponent: 0, // function Counter() {…}
  ClassComponent: 1, // class Counter extends React.Component {…}
  HostRoot: 3, // the root of the tree, made by createRoot()
  HostPortal: 4, // createPortal(children, otherContainer)
  HostComponent: 5, // a DOM tag: <div>, <button>…
  HostText: 6, // a piece of text
  Fragment: 7, // <>…</> and <Fragment>
  Mode: 8, // <StrictMode>
  ContextConsumer: 9, // <Context.Consumer>
  ContextProvider: 10, // <Context value={…}>, or <Context.Provider>
  ForwardRef: 11, // forwardRef(…)
  Profiler: 12, // <Profiler>
  SuspenseComponent: 13, // <Suspense>
  MemoComponent: 14, // memo(Component, customCompare)
  SimpleMemoComponent: 15, // memo(function) with the default comparison
  LazyComponent: 16, // lazy(() => import(…)) before it has loaded
  IncompleteClassComponent: 17, // a class that threw while mounting
  DehydratedFragment: 18, // server HTML that is not hydrated yet
  SuspenseListComponent: 19, // <SuspenseList>
  ScopeComponent: 21, // experimental
  OffscreenComponent: 22, // a hidden subtree, inside Suspense and Activity
  LegacyHiddenComponent: 23, // internal
  CacheComponent: 24, // the cache boundary behind cache()
  TracingMarkerComponent: 25, // experimental
  HostHoistable: 26, // <title>, <meta>, <link> moved into <head>
  HostSingleton: 27, // <html>, <head>, <body>: one of each
  IncompleteFunctionComponent: 28, // a function component that threw while mounting
  Throw: 29, // stands in for a child that threw
  ViewTransitionComponent: 30, // <ViewTransition> (experimental)
  ActivityComponent: 31, // <Activity>
};
```

The missing numbers, 2 and 20, belonged to kinds that React has since removed. Most of these you will rarely see. Four cover nearly every tree:

- **FunctionComponent (0).** Your components. `type` is your function, and React calls it during render.
- **HostRoot (3).** The top of every tree. There is exactly one per `createRoot()` call.
- **HostComponent (5).** Every DOM tag. `type` is the tag name as a string, and `stateNode` is the real DOM node.
- **HostText (6).** A piece of text inside a DOM tag.

"Host" means the platform React renders to: the browser DOM for react-dom, native views for React Native. Host fibers are the ones that become something real on screen; everything else only organizes them.

### Does text get its own fiber?

Usually, yes. Text between tags becomes a **HostText** fiber whose `type` is `null`. It does not borrow the type of the component around it: text has no type at all, and the string itself is stored as the fiber's props. Its `return` points to its parent fiber, the DOM tag it sits in.

There is one shortcut. When a DOM tag's **only** child is a string or a number, as in `<h1>Hello</h1>`, React skips the text fiber and sets the tag's `textContent` directly. As soon as text is mixed with anything else, as in `<button>{label}: {count}</button>`, every piece of text gets its own fiber, so React can update each piece on its own.

## One app, every fiber

Here is a small app. After its first render, React holds nine fibers for it:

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

createRoot(document.getElementById("root")).render(<App />);
```

Pick a fiber on the left to see its fields. The `return`, `child` and `sibling` values are links: follow them to walk the tree the way React does.

<!-- widget:catalog -->

A few things stand out once you click around:

- **`type` comes in three flavors.** A function reference for `App` and `Counter`, a string for `<main>`, `<h1>` and `<button>`, and `null` for the root and the text.
- **Leaves have `child: null`, and last children have `sibling: null`.** There is no array of children anywhere: a parent knows only its first child.
- **`<h1>` has no child at all.** That is the text shortcut from above. `<button>` has three text children, because its text is mixed.
- **Only the HostRoot has an `alternate` so far.** Every other fiber gets its twin the first time it updates. The next chapter explains the twins.
- **`pendingProps` and `memoizedProps` are equal.** They differ only while a render is in progress: `pendingProps` holds the new props, `memoizedProps` the ones from the last finished render. When they are the same object, React can skip the fiber.

> **Remember:** a fiber is React's long-lived record of one element. Its `tag` says what kind it is, its `type` says which component or tag, and its props and state are kept between renders.

The next chapter connects the fibers into a tree, and shows how React walks it and keeps a second copy.
