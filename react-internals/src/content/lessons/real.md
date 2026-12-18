## The model, checked against the real thing

Why this page? Everything in the lab comes from a model, and a model is only useful if it matches the real thing. The lab runs a small copy of React written for this site, so it can pause after every step. This page has no copy: it runs the same experiments on the real **React 19** that renders the page you are reading, then reads the fiber trees out of it. Click a box to see its real fields.

<!-- widget:real -->

## How the page reaches React's private data

React does not offer an API for this. When you call `createRoot(container)`, react-dom quietly stores the root fiber on the container element, under a property whose name ends in a random suffix:

```js
const key = Object.keys(container).find((name) => name.startsWith("__reactContainer$"));
const hostRootFiber = container[key];
const current = hostRootFiber.stateNode.current; // the tree on screen right now
```

From there it is the same walk as in the fibers chapter: follow `child` and `sibling` down the tree, and `alternate` across to the other one. DOM nodes have a similar `__reactFiber$…` key pointing back at their own fiber.

## What to compare with the lab

- **Tags, flags and lanes are real numbers.** You will see extra flag bits the lab leaves out, such as "static" flags React keeps between renders.
- **The hook list has the same shape.** State hooks have a queue, effects have deps, refs are `{ current }`.
- **Both trees exist.** After your first update, every fiber has an alternate.

## Why hook names are guesses here

Real hook links carry no names, as the hooks chapter showed. This page guesses from each link's shape: a queue with a dispatch function means `useState` or `useReducer`, an object with `create` and `deps` means an effect, `{ current }` means `useRef`, a pair of value and deps means `useMemo`. DevTools does better by re-running your component with a recording dispatcher.

> **Careful:** everything on this page depends on React's private internals. It works on React 19 today, and a future version may move things around.
