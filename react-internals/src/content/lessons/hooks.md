## A function cannot remember

A function component is an ordinary function. Each render is a fresh call, and when the call returns, its local variables are gone: nothing points to them any more, so the garbage collector frees them. Yet this works:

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

After a click, `Counter` runs again from the top, and `useState(0)` returns `1`, not `0`. The value cannot live inside the function, so it lives somewhere that outlives every call: the component's **fiber**. From the Fibers chapter, a fiber stays alive for as long as the component is on screen, and React has it in hand while it calls your function.

So the real question is how a hook call, which carries no name and no ID, finds its own value on the fiber. The answer is a linked list and a counter.

## The storage: a linked list on the fiber

A **linked list** is a chain of objects. Each object holds some data, plus one field, `next`, that points to the following object. The last one has `next: null`. You keep a pointer to the first object, and reach any other by following `next` from there:

<!-- widget:linked-list text -->

Hooks use exactly this shape. `fiber.memoizedState` points to the first **hook object**, and each hook object's `next` points to the one for the following hook call. One object per hook call, in the order the calls happened.

Why a linked list and not an array? React does not know in advance how many hooks a component will call. During the first render it simply attaches a new object to the end of the chain for each call, and on every later render it only ever needs "the next one". A chain does both with one pointer.

## What each hook object holds

Every hook object has the same fields:

```js
{
  memoizedState: 0,  // this hook's value (its meaning depends on the hook)
  baseState: 0,      // the state queued updates start from
  baseQueue: null,   // updates a previous render skipped (low priority)
  queue: {…},        // where setState puts new updates
  next: null,        // the hook object for the next hook call, or null
}
```

`memoizedState` holds something different for each kind of hook:

| Hook | What `memoizedState` holds |
| --- | --- |
| `useState`, `useReducer` | the current state value |
| `useRef` | the ref object, `{ current: … }` |
| `useMemo` | `[value, deps]` |
| `useCallback` | `[callback, deps]` |
| `useEffect`, `useLayoutEffect` | an effect object: `{ create, deps, inst: { destroy }, … }` |

The hook object records no name and no type. Looking at a list, nothing tells you that object #1 belongs to `useRef`: only its position does. `useContext` is the odd one out: it reads the nearest provider directly and adds no object to the list at all.

## The counter: one cursor walks the list

While your component runs, React keeps a cursor into that list and moves it one step per hook call. It also knows which fiber is rendering, in a variable called `currentlyRenderingFiber`. On the first render, each hook call appends a new object:

```js
function mountWorkInProgressHook() {
  const hook = {
    memoizedState: null,
    baseState: null,
    baseQueue: null,
    queue: null,
    next: null,
  };

  if (workInProgressHook === null) {
    currentlyRenderingFiber.memoizedState = hook; // the first hook starts the list
  } else {
    workInProgressHook.next = hook; // every later hook is linked to the previous one
  }

  workInProgressHook = hook;
  return hook;
}
```

On every later render, each hook call follows the existing list instead:

```js
function updateWorkInProgressHook() {
  // Move the cursor to the next hook object of the list on screen…
  currentHook = currentHook === null ? currentFiber.memoizedState : currentHook.next;

  // …and copy it into the draft fiber's list, linked the same way.
  const hook = { ...currentHook, next: null };
  // (appended to the draft's list exactly like in mountWorkInProgressHook)
  return hook;
}
```

So the first `useState` call gets the first object, the second call gets the second object, and so on. Position is the only identity a hook has. The cursors reset to `null` before every render, so every render starts again at the head of the list.

How does `useState` know whether to append or to follow? That choice belongs to the **dispatcher**, the subject of the next chapter. For now, the counting is what matters.

## Why the order must never change

Now the Rules of Hooks follow on their own. Here is a form that breaks them:

```jsx
function Profile({ showNickname }) {
  const [name, setName] = useState("Ada");

  if (showNickname) {
    const [nickname, setNickname] = useState("ace");
  }

  const [age, setAge] = useState(36);
  // …
}
```

The first render has `showNickname` set to `true`, so three hooks run, and the list holds three objects: `"Ada"`, `"ace"`, `36`. On the next render `showNickname` is `false`, and the calls line up with the list by position:

| Call | Hook object it reads | Value it gets |
| --- | --- | --- |
| 1st, `useState("Ada")` for `name` | #0 | `"Ada"`, correct |
| 2nd, `useState(36)` for `age` | #1, which belongs to `nickname` | `"ace"`, wrong |
| (none) | #2, which belongs to `age` | left unused |

`age` is now the string `"ace"`. React cannot tell, because it only counts. At the end of the render it notices that the list still has an unused object and throws "Rendered fewer hooks than expected". With the condition the other way round, a call finds no object left and React throws "Rendered more hooks than during the previous render".

Flip the condition between two renders and see how the calls line up:

<!-- widget:hook-order text -->

In development builds React also records each hook's kind and warns as soon as the order changes. In production it does not check, it only reads the wrong object.

> **Remember:** hook state lives on the fiber, as a linked list of hook objects. Each hook call is matched to an object by its position, so the calls must happen in the same order on every render.

You can break hook order for real in the [lab](/lab?scenario=conditional-hook). The next chapter shows how a call to `useState` reaches this list at all, and what `setState` does to it.
