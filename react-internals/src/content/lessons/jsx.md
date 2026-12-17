## A tag is a function call

Browsers do not understand JSX. Before your code runs, a compiler (Babel, SWC, oxc, esbuild) rewrites every tag into an ordinary function call. This line:

```jsx
const greeting = <h1 className="title">Hello</h1>;
```

becomes this:

```js
import { jsx as _jsx } from "react/jsx-runtime";

const greeting = _jsx("h1", { className: "title", children: "Hello" });
```

The tag name becomes the first argument. The attributes become a props object, and whatever sits between the tags becomes `props.children`. The import is added for you. That is why, since React 17, you no longer write `import React from "react"` just to use JSX.

Try it below. Change a tag, add an attribute, nest something, and watch the middle column follow.

<!-- widget:explorer -->

## An element is just an object

`jsx()` does almost nothing. It checks for a `key`, then returns a small object that describes what you want on screen:

```js
{
  $$typeof: Symbol.for("react.transitional.element"),
  type: "h1",
  key: null,
  props: { className: "title", children: "Hello" },
}
```

That object is called a **React element**. It has no methods and no connection to the DOM, and it is cheap to create. React makes a fresh set on every render and throws the old ones away.

The odd `$$typeof` field is a safety check. A symbol cannot come from JSON, so a string sent by a server can never pass as an element.

## Lowercase or capitalized

The compiler decides by the first letter:

```jsx
<button />  // → jsx("button", {})   the type is a string: a DOM tag
<Button />  // → jsx(Button, {})     the type is your function
```

A string type tells React to create a real DOM node later. A function type tells React to call that function later. This is the only reason components must start with a capital letter.

## Your component has not run yet

Look at the counter under the explorer: `Card` was called **zero times**. Writing `<Card title="Hello" />` only builds an object whose `type` points at `Card`. Nothing calls it.

React calls `Card` later, during the **render phase**, when it reaches that spot in the tree. It may call it once, several times, or not at all if nothing changed. That is why components should not have side effects in their body: you do not control when they run.

## Children and keys

Several children become an array, and the compiler switches to `jsxs` ("s" for static children), so React knows the array was written by hand and needs no key warnings:

```js
_jsxs("ul", { children: [_jsx("li", { children: "a" }), _jsx("li", { children: "b" })] });
```

`key` is the one attribute that does not end up in props. It is moved onto the element itself, because React uses it to match items between renders. More on that with fibers.

> **Remember:** JSX is a function call, the call returns a plain object, and building that object never runs your component.

The next chapter follows those objects into React, where they become **fibers**.
