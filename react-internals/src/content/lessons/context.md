## A value that skips the props

Some values are needed all over the tree: the theme, the signed-in user, the language. Passing them through every component's props in between is tedious, so React lets a component provide a value and any component below it read that value directly:

```jsx
const ThemeContext = createContext({ theme: "light" });

function App() {
  const [theme, setTheme] = useState("light");
  const value = useMemo(() => ({ theme }), [theme]);

  return (
    <ThemeContext value={value}>
      <Layout />
    </ThemeContext>
  );
}

// memo, and no props: after the first render, memo always skips it
const Layout = memo(function Layout() {
  return (
    <>
      <Sidebar />
      <Content />
      <StatusBar />
    </>
  );
});

function Sidebar() {
  return <nav>…</nav>; // does not read the theme
}

function Content() {
  return <ThemedLabel />; // does not read the theme either
}

function ThemedLabel() {
  const { theme } = useContext(ThemeContext);
  return <p className={theme}>…</p>;
}

function StatusBar() {
  const { theme } = use(ThemeContext); // use() reads context too
  return <footer className={theme}>…</footer>;
}
```

Since React 19 the context object is its own provider: `<ThemeContext value>` is the same as the older `<ThemeContext.Provider value>`. Below is exactly this app. Each box is one component, and its badge counts how many times React called it. Try each button:

<!-- widget:context text -->

What to notice:

- **Re-rendering `App` alone renders nothing below it.** `Layout` is skipped by `memo`, and so is everything inside it.
- **Changing the theme reaches `ThemedLabel` and `StatusBar` anyway**, straight through the skipped `Layout` and `Content`. Only the components that read the context render.
- **With a new value object on every render**, even "re-render App" reaches both readers. The theme is the same, but the value is a different object.

To explain all three, this chapter follows the context through three moments: when a provider renders, when a component reads, and when the value changes.

## A context is one object with one slot

`createContext` does very little. It builds a plain object and returns it. Here is what `createContext("system")` returns, for a theme context whose default is `"system"` (a plain string this time, to keep the values short):

```js
// const ThemeContext = createContext("system"), simplified from the react package
const ThemeContext = {
  $$typeof: REACT_CONTEXT_TYPE,
  _currentValue: "system", // the value a reader gets right now
  Provider: null,
  Consumer: null,
};
ThemeContext.Provider = ThemeContext; // so <ThemeContext value> works
ThemeContext.Consumer = { $$typeof: REACT_CONSUMER_TYPE, _context: ThemeContext };
```

There is no list of providers in it and no link to the tree. There is one slot, `_currentValue`, which starts with the default you passed. Yet two components can read the same context and get different values when they sit under different providers. One slot, different answers: the trick is that React changes the slot while it walks the tree.

## A provider is a fiber with a stack

`<ThemeContext value="dark">` creates a fiber with the tag `ContextProvider`. It draws nothing. Its whole job happens during the walk from the Trees chapter, which begins each fiber on the way down and completes it on the way back up:

```js
// begin, on the way down
function pushProvider(fiber, context, nextValue) {
  push(valueCursor, context._currentValue, fiber); // save the value that was there
  context._currentValue = nextValue;
}

// complete, on the way back up
function popProvider(context, fiber) {
  context._currentValue = valueCursor.current; // put the saved value back
  pop(valueCursor, fiber);
}
```

A provider is completed only after everything inside it is completed. So between its begin and its complete, the slot holds its value, and exactly the fibers inside it are begun in that window.

To see that, the next widget uses a small app of its own, shown on its left: `App` renders a `Toolbar` outside any provider, and a `Page` inside a `"dark"` provider. `Page` renders a `Header`, a `Card` inside a second, `"light"` provider, and a `Footer`. All four of `Toolbar`, `Header`, `Card` and `Footer` read the theme. Step through the walk and watch the highlighted line, the slot and the saved values:

<!-- widget:provider-stack -->

What to notice:

- **`Toolbar` gets `"system"`.** There is no `"system"` provider: that value is the default passed to `createContext`, still in the slot because no provider has been begun yet.
- **`Card` gets `"light"` and `Header` gets `"dark"`.** Neither one searches for its provider. Each reads the slot, and the slot holds whatever the closest open provider put there.
- **`Footer` gets `"dark"` again**, although it comes after the `"light"` provider. Completing that provider popped the saved `"dark"` back into the slot.

### What changes, and what does not

It is tempting to picture React swapping the value into each reader's props and back. Nothing like that happens: **no fiber's props change at any step.** The provider's props hold the value, `{ value: "dark" }`, and React only reads them. Readers get no value through props at all. The one thing that changes is a single field on the context object, `ThemeContext._currentValue`. In walk order:

```js
// begin <ThemeContext value="dark">
stack.push(ThemeContext._currentValue); // "system"
ThemeContext._currentValue = providerFiber.pendingProps.value; // "dark"

// begin Header: React calls Header(), and inside it useContext does
const theme = ThemeContext._currentValue; // "dark", into a local variable

// complete <ThemeContext value="dark">
ThemeContext._currentValue = stack.pop(); // "system" again
```

So the "reference" a reader holds between the push and the pop is the slot itself. While `Header()` runs, the slot holds `"dark"`, `useContext` copies it into the local `theme`, and the fiber writes down that it read it (next section). By the time the provider completes, `Header` has already rendered with its value.

It is also a single pass. React does not render the components that ignore the context first and the readers later: every component is called in its normal turn during the one walk, and a reader simply finds the right value in the slot when its turn comes.

The stack is needed because providers nest: the last one entered is the first one left. In React it is one plain array, `valueStack`, with an index, shared by every context in the app. That works because pushes and pops always come in the same nested order as the tree. Development builds also keep a parallel array of the fibers that pushed, and warn if a pop does not match its push.

## Reading context leaves a note

`useContext(ThemeContext)` and `use(ThemeContext)` end up in the same function, `readContext`. It returns `_currentValue`, and it also writes down what the component read, in a list on the component's fiber:

```js
function readContext(context) {
  const value = context._currentValue;
  const item = { context, memoizedValue: value, next: null };

  if (lastContextDependency === null) {
    fiber.dependencies = { lanes: NoLanes, firstContext: item }; // the first read
  } else {
    lastContextDependency.next = item; // later reads are appended
  }
  lastContextDependency = item;

  return value;
}
```

Here is when that runs. As the walk reaches a reader's fiber, say `Header`, React does not put the value into the fiber first. It empties the fiber's list, then calls the component, and the component pulls the value from the slot while it runs:

```js
// beginWork(fiber) for a function component (updateFunctionComponent)
prepareToReadContext(fiber); // fiber.dependencies.firstContext = null

// renderWithHooks: fiber.type is the function, Header
const children = fiber.type(fiber.pendingProps); // Header({})

// ...inside Header, useContext(ThemeContext) runs readContext:
//   const value = ThemeContext._currentValue;   // pull: "dark", put there by the provider's begin
//   append { context: ThemeContext, memoizedValue: value } to fiber.dependencies // the receipt
//   return value;                                // Header's local `theme`
```

The walk's push and pop make sure the slot holds the right value at the moment `Header` is called. The list entry is written after the value is read, as a receipt: it is not how the value reaches `Header`, but it is how React later finds `Header` when the value changes.

Follow one render of `StatusBar` from the first app, extended to also read who is signed in from a second context:

<!-- widget:dependency-list -->

So a fiber has two separate lists. `memoizedState` holds hook objects, in call order, as in the Hooks chapter. `dependencies` holds what the fiber read from contexts, and the value it got each time. Three things follow:

- **`use(ThemeContext)` may be called inside an `if`.** Reading a context creates no hook object, so there is no position in the hook list to keep stable.
- **`useContext` still follows the rules of hooks** in development: React counts it in the call order and warns if the order changes, even though production does not need it.
- **The list is rebuilt on every render.** If a component stops reading a context, it drops out of the list, and changes to that context no longer reach it.

## How a change finds its readers

Most of the time a new value needs no special work. When `App` renders with a new theme, its children render too, and each reader calls `readContext` and gets the new value from the slot.

The hard case is a component that React is about to skip, like `Layout` behind `memo`. Skipping happens in a function called `bailoutOnAlreadyFinishedWork`. If nothing below has work scheduled, it returns `null` and React never looks at the subtree. But a reader somewhere inside it needs the new value. So before giving up on the subtree, the bailout checks the contexts above:

```js
function bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes) {
  if ((renderLanes & workInProgress.childLanes) === 0) {
    // Nothing below has work. Did a provider above change its value?
    propagateParentContextChanges(current, workInProgress, renderLanes);

    if ((renderLanes & workInProgress.childLanes) === 0) {
      return null; // still nothing: skip the whole subtree
    }
  }
  return cloneChildFibers(current, workInProgress); // go on into the children
}
```

That check goes up and then down. Step through it with the app from the top of the chapter (`App`, the provider, `Layout`, `Sidebar`, `Content`, `ThemedLabel`, `StatusBar`), then switch to "same value" and step again:

<!-- widget:propagation -->

The three parts of the search:

1. **Look up.** From the fiber being skipped, follow `return` pointers upward. At every provider, compare the new `value` prop with the old one using `Object.is`. Collect the contexts that changed.
2. **Look down.** Search the skipped subtree for fibers whose `dependencies` list one of those contexts. Give each one the render's lane (`fiber.lanes`), and mark `childLanes` on every fiber between it and the starting point, so the render can find its way down.
3. **Skip, but not all of it.** Fibers with only `childLanes` are not called, but React goes through them. The readers, which now have lanes of their own, are called.

React calls this lazy propagation: the search runs only when a bailout is about to skip something, never when a provider renders. Once a fiber has been searched it is flagged, and later bailouts below it stop their upward walk there, so the same subtree is not searched twice in one render.

This is why `memo` cannot hide a context change from the components that read it, and why `Sidebar` and `Content` stay as they were: nothing in their `dependencies` points at the context.

## The new-object trap

The look-up step compares values with `Object.is`, the same identity check React uses for state. `value={{ theme }}` builds a new object every time `App` renders, so the comparison says "changed" on every render, and every reader renders with it, even when the theme is the same. That is the switch in the first widget.

Keep the value stable: memoize it with `useMemo` as in the first example, or pass a primitive such as the theme string itself. The React Compiler memoizes values like this one automatically.

It also helps to split contexts by how often they change. One context holding both the user and a ticking clock makes every reader of the user render once a second.

**Remember:** a context is one object with one slot, `_currentValue`. A provider writes its value into the slot on the way down and puts the old value back on the way up. Reading a context records `{ context, memoizedValue }` on the fiber, separate from the hooks. When React is about to skip a subtree, it looks up for providers whose value changed by `Object.is`, then down for fibers that read them, and renders exactly those.
