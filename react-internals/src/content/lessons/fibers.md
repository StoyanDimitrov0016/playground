## Elements are thrown away, fibers stay

Every render makes new elements. But React has to remember things between renders: the value in your `useState`, the DOM node it created, the effects it still has to clean up. Elements cannot hold any of that, because they are rebuilt every time.

So for each element in the tree, React keeps a long-lived object called a **fiber**. A fiber is React's record of one component or tag. Here is a trimmed-down version:

```js
{
  tag: 0,                 // what kind: 0 = function component, 5 = DOM tag, 6 = text
  type: Counter,          // copied from the element
  key: null,

  return: parentFiber,    // the parent
  child: firstChildFiber, // the first child only
  sibling: nextFiber,     // the next child of the same parent

  pendingProps: {...},    // props for this render
  memoizedProps: {...},   // props from the last render
  memoizedState: hook1,   // for components: the first hook (see the next chapter)
  stateNode: null,        // for DOM tags: the real DOM node

  flags: 0,               // jobs for the commit phase: insert, update, delete…
  lanes: 0,               // pending updates on this fiber, as priority bits
  alternate: otherFiber,  // its twin in the other tree
}
```

## Three pointers make the tree

A fiber does not hold an array of children. It holds three single pointers: `child` to its **first** child, `sibling` to the next one, and `return` back up to its parent. Toggle them below to see each kind on its own.

<!-- widget:pointers -->

Why not a plain `children` array? With these three pointers React can walk the whole tree in a simple loop, with no recursion and no call stack to unwind:

```js
function workLoop() {
  while (workInProgress !== null) {
    performUnitOfWork(workInProgress); // handle one fiber, move to child, sibling or return
  }
}
```

Because each step handles one fiber and then returns to the loop, React can stop after any fiber, let the browser do something urgent, and pick up exactly where it left off. That is what makes rendering interruptible.

## Same type, same place: same fiber

When a component renders again, React compares the new elements with the existing child fibers, one position at a time. This is called **reconciliation**:

- same `type` and same `key` at that position: the fiber is **reused**, and its state survives;
- anything else: a new fiber is created, and the old one, with all its state, is deleted.

```jsx
// Switching the type at one spot throws away all the state below it:
{isAdmin ? <AdminPanel /> : <UserPanel />}

// A key lets each Row keep its state when the list is reordered:
{items.map((item) => <Row key={item.id} item={item} />)}
```

## Two trees, one pointer

React never edits the tree that is on screen while it works. It keeps **two** versions of each fiber, linked through `alternate`:

- **current**: what is on screen now;
- **work-in-progress**: the draft React builds during render.

The draft does not allocate new fibers every time. `createWorkInProgress` reuses the `alternate` object from the previous render and overwrites its fields. Step through it:

<!-- widget:double-buffer -->

When the draft is finished, the commit phase applies the DOM changes and then flips a single pointer, `root.current = finishedWork`. The draft becomes the screen, and the old screen becomes the spare that the next render will reuse. Game engines call this **double buffering**.

> **Remember:** a fiber is React's long-lived record of one element. Fibers form a tree through `child`, `sibling` and `return`, and every fiber has a twin in the other tree.

In the [lab](/lab?scenario=keys) you can watch both trees change as you reorder a list.
