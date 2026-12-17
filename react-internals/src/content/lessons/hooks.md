## Where does `useState` keep its value?

A function component is just a function. When it returns, its local variables are gone. Yet this works:

```jsx
function Counter() {
  const [count, setCount] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    document.title = `Clicked ${count} times`;
  }, [count]);

  return <button onClick={() => setCount(count + 1)}>{count}</button>;
}
```

The value survives because it is not stored in the function. It is stored on the component's **fiber**, in `fiber.memoizedState`. For a function component, that field holds the first **hook object**, and each hook object points to the next one. It is a linked list, one link per hook call, in call order:

<!-- widget:hook-list -->

Each link looks roughly like this:

```js
{
  memoizedState: 0,     // the current value (for useEffect: the effect object)
  baseState: 0,         // the value updates are applied on top of
  queue: { pending },   // setState calls waiting to be applied (a circular list)
  next: nextHook,       // the next hook in this component, or null
}
```

## How does React know which hook is which?

It doesn't. There is no name, no ID and no line number anywhere in that list. React only counts.

The `useState` you import from `react` is a tiny forwarder. It calls whatever **dispatcher** is currently plugged in:

```js
export function useState(initialState) {
  return ReactSharedInternals.H.useState(initialState);
}
```

Right before calling your component, the reconciler plugs in the right dispatcher:

- on the **first render**, every hook call **adds** a new link to the end of the list;
- on **every later render**, every hook call **takes the next** link from the existing list.

So the first `useState` call gets the first link, the second call gets the second link, and so on. Position is the only identity.

## Why the Rules of Hooks exist

Now the rule "do not call hooks inside conditions or loops" follows on its own. Put a hook inside an `if`, flip the condition between two renders, and see how the calls line up with the links:

<!-- widget:hook-order -->

When the condition changes, every hook after it reads a link that belongs to a different hook. A `useEffect` could receive the state of a `useState`. If the number of calls changes, React runs out of links ("Rendered more hooks than during the previous render") or has some left over.

In development, React also records each hook's type and warns as soon as the order changes. In production it does not check; it just reads the wrong link.

## How `setState` finds its way back

`setState` has no idea where it was written either. It was created with its fiber and its queue already attached:

```js
const dispatch = dispatchSetState.bind(null, currentlyRenderingFiber, queue);
```

Calling it adds an update to that queue, marks the fiber and its parents as having pending work, and asks React to schedule a render. The new value is computed during that render, when the hook reaches its link again.

> **Remember:** hook state lives on the fiber as a linked list. React matches each call to a link by position, so the calls must happen in the same order every render.

DevTools shows hook names by calling your component a second time with a special recording dispatcher, then matching the calls to the list by position too. You can break hook order for real in the [lab](/lab?scenario=conditional-hook).
