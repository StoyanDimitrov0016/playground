## Describe the screen, not the steps

Say you want a counter on the page: a number and a button that adds one. With only the browser's DOM API, you write out the steps:

```js
let value = 0;

const label = document.createElement("p");
label.textContent = "Count: 0";

const button = document.createElement("button");
button.textContent = "Add";
button.addEventListener("click", () => {
  value += 1;
  // Every place that shows `value` needs a line like this:
  label.textContent = `Count: ${value}`;
});

document.body.append(label, button);
```

This is **imperative** code: a list of instructions. What you see on screen is whatever is left after running them in order. To know what the page looks like, you replay the steps in your head. Each change needs its own instructions, and if you forget to update one place that shows the value, the screen quietly goes stale.

React lets you write the same thing **declaratively**: you describe what the screen should look like for a given state, and React works out the DOM calls.

```jsx
function Counter() {
  const [value, setValue] = useState(0);

  return (
    <>
      <p>Count: {value}</p>
      <button onClick={() => setValue(value + 1)}>Add</button>
    </>
  );
}
```

There is no "now update the paragraph" line. When `value` changes, React calls `Counter` again, gets a fresh description, compares it with the previous one and makes only the DOM changes that differ. You think in states ("with 3, the screen says 3"), not in transitions ("when clicked, find the paragraph and change its text"), which is how people naturally describe a UI.

JSX is the syntax for writing that description. It looks like the HTML you want to end up with, so reading the code is close to reading the screen.

JSX was created at Facebook together with React, but it is not part of React. It is a syntax extension to JavaScript with [its own specification](https://github.com/facebook/jsx), and it says nothing about what a tag means. That is decided by the library it is compiled for: React here, but Preact, Solid and Vue accept JSX too, each in its own way.

This chapter follows one description from the moment you type it to the moment React receives it. There are four stops: the compiler, the object it produces, how that object is protected, and how React reads lists of them.

## The compiler turns each tag into a call

Browsers do not understand JSX. Before your code runs, a compiler (Babel, SWC, oxc or esbuild) rewrites every tag into an ordinary function call. This line:

```jsx
const greeting = <h1 className="title">Hello</h1>;
```

becomes this:

```js
import { jsx as _jsx } from "react/jsx-runtime";

const greeting = _jsx("h1", { className: "title", children: "Hello" });
```

Each part of the tag lands in a fixed place:

- the tag name is the first argument;
- the attributes become the props object;
- whatever sits between the tags becomes `props.children`.

The compiler also writes the import line for you. The underscore in `_jsx` is only a precaution: the compiler renames the import so it cannot clash with a variable called `jsx` in your own file. It is still the same `jsx` function.

The first argument depends on the first letter of the tag:

```jsx
<button />  // → _jsx("button", {})   a string: a DOM tag
<Button />  // → _jsx(Button, {})     your function
```

A lowercase tag becomes a string, which tells React to create a DOM node. A capitalized tag becomes a reference to your function, which tells React to call it. This is the only reason components must start with a capital letter.

Try it here. Change a tag, add an attribute, nest something, and watch the compiled code follow:

<!-- widget:explorer text -->

## The call returns a React element

You will meet three names for what is really one thing at three moments:

1. **In your source** it is a tag: `<h1 className="title">Hello</h1>`. People call this a "JSX element", and TypeScript types it as `JSX.Element`.
2. **After compiling** it is a call: `_jsx("h1", { className: "title", children: "Hello" })`.
3. **When the call runs** it returns an object, and that object is a **React element**.

So the result of `_jsx(…)` and "a React element" are the same thing. The function does very little: it takes the `key` out of the attributes, then returns this:

```js
{
  $$typeof: Symbol.for("react.transitional.element"),
  type: "h1",
  key: null,
  props: { className: "title", children: "Hello" },
}
```

Every element has these four fields, so every element has the same shape:

- `type` is the first argument: a tag name or your function.
- `props` holds the attributes and the children.
- `key` is `null` because this tag has no `key` attribute. `null` means "no name: match me by position". You will see why that matters at the end of the chapter.
- `$$typeof` marks the object as a real element. It gets its own section next.

An element has no methods and no link to the DOM. It is a plain description, cheap to create and cheap to throw away, and React makes a fresh set on every render. In development builds React also freezes it, so it cannot be changed after it is made.

Nested tags give nested calls, and nested calls give nested objects. This JSX:

```jsx
<nav className="menu">
  <ul>
    <li>Inbox</li>
    <li>Sent</li>
  </ul>
</nav>
```

compiles to calls inside calls. They run from the inside out, so the `li` elements exist before the `ul` that holds them:

```js
_jsx("nav", {
  className: "menu",
  children: _jsxs("ul", {
    children: [_jsx("li", { children: "Inbox" }), _jsx("li", { children: "Sent" })],
  }),
});
```

The result is one element whose props hold the next one, down to the text. The `ul` has two children, so its `children` is an array:

```js
{
  $$typeof: Symbol.for("react.transitional.element"),
  type: "nav",
  key: null,
  props: {
    className: "menu",
    children: {
      $$typeof: Symbol.for("react.transitional.element"),
      type: "ul",
      key: null,
      props: {
        children: [
          {
            $$typeof: Symbol.for("react.transitional.element"),
            type: "li",
            key: null,
            props: { children: "Inbox" },
          },
          {
            $$typeof: Symbol.for("react.transitional.element"),
            type: "li",
            key: null,
            props: { children: "Sent" },
          },
        ],
      },
    },
  },
}
```

This object is what a component returns, and it is all React has to work with during render.

### Building an element does not run your component

Look at the line under the explorer: `Card` was called **zero times**. Writing `<Card title="Hello" />` only builds an element whose `type` points at `Card`. Nothing calls it.

React calls `Card` later, during the **render phase**, when it reaches that spot in the tree. It may call it once, several times, or not at all if nothing changed. That is why a component body should not have side effects: you do not control when it runs.

### Host components: the elements that reach the screen

Your components never reach the screen themselves. They only return more elements, and React keeps calling them until everything left is DOM tags and text. React's code calls those **host components**, and the name comes from how React is split into packages:

- **react** defines elements and hooks. It knows nothing about screens.
- **react-reconciler** compares the old and new elements and works out what has to change. It does not know about screens either.
- **scheduler** decides when that work runs.
- **react-dom** is the **renderer**: the only part that knows how to create a `<button>` or set its text.

The platform a renderer draws on is the **host**. For react-dom it is the browser DOM, for React Native it is iOS and Android views. The reconciler is shared, and each renderer plugs in its own host code. A host component is therefore an element whose type is a host thing, like `"button"`. On the fiber canvas in the lab they appear as tag 5 (`HostComponent`), next to tag 6 (`HostText`, a piece of text) and tag 3 (`HostRoot`, the container you passed to `createRoot`).

## Why every element carries `$$typeof`

React renders strings, numbers, elements and arrays of those. So it needs a reliable way to tell "this object is an element" from "this is some other object". Imagine a comments section that shows text from your server:

```jsx
<p>{comment.text}</p>
```

You expect `comment.text` to be a string. Now suppose a bug on the server lets someone save an object there instead, shaped like an element:

```json
{
  "text": {
    "type": "div",
    "props": {
      "dangerouslySetInnerHTML": {
        "__html": "<img src=x onerror=stealCookies()>"
      }
    }
  }
}
```

If React accepted any object with `type` and `props` as an element, it would render that `div`, and the attacker's HTML would run in every reader's browser. This is a cross-site scripting attack. Early React recognized elements by plain fields that JSON can carry, so it was open to exactly this.

React 0.14 (2015) closed the gap with `$$typeof`. Its value is a **Symbol**, and JSON cannot contain symbols: `JSON.parse` only produces strings, numbers, booleans, `null`, arrays and plain objects. Whatever a server sends, the parsed object can never have the right `$$typeof`, so React refuses it with "Objects are not valid as a React child" instead of rendering it.

### The same symbol, every time

A symbol made with `Symbol(…)` is new every time, even with the same name. React uses `Symbol.for(…)` instead, which looks the name up in a registry shared by the whole page:

```js
// Symbol(): a brand-new symbol every time
Symbol("react.element") === Symbol("react.element"); // false

// Symbol.for(): one shared symbol per name
Symbol.for("react.element") === Symbol.for("react.element"); // true
```

So the value is the same on every render, and in every copy of React 19 on the page: a library that bundles its own copy of React still makes elements your app accepts. Attacker data gains nothing from this, because JSON cannot hold a symbol of any kind.

The name does change between major versions. React 19 moved from `"react.element"` to `"react.transitional.element"`, because it changed the element's shape: `ref` is now an ordinary prop. When React 19 meets an element with the old name, made by an older copy of React, it reports a clear error instead of misreading it.

### And with Server Components

Server Components run on the server and send their elements to the browser over the network, so the elements must become text on the way, and the symbol cannot survive that trip. React's streaming format, called "Flight", writes each element as a small marked array, roughly `["$", "h1", null, { "children": "Hello" }]`. React's own code in the browser turns those back into real elements with the symbol.

The protection holds here too. The `"$"` marker counts only where Flight itself wrote it. When one of your strings happens to start with `$`, Flight escapes it before sending, so text from a database can never be read back as an element.

## Children and keys

Back to the shape of `props.children`. It depends on what you wrote between the tags:

```jsx
<p>Hello</p>
// → _jsx("p", { children: "Hello" })          one child: the value itself

<ul>
  <li>Inbox</li>
  <li>Sent</li>
</ul>
// → _jsxs("ul", { children: [_jsx("li", …), _jsx("li", …)] })   several: an array
```

When the children are written out by hand, the compiler calls `jsxs` ("s" for static). The array was typed in the source, so its length and order can never change, and React has nothing to track.

A list built from data is different:

```jsx
<ul>
  {folders.map((folder) => (
    <li key={folder.id}>{folder.name}</li>
  ))}
</ul>
// → _jsx("ul", {
//     children: folders.map((folder) =>
//       _jsx("li", { children: folder.name }, folder.id),
//     ),
//   })
```

Here the array is made at run time. It can grow, shrink and reorder between renders, so React needs a way to tell its items apart on the next render. That is the job of the key. A single child never needs one, because there is nothing to confuse it with. Notice where the key went: it is the **third argument** of `_jsx`, not a prop. The explorer shows the same thing for `key="first"` on `Card`.

### What goes wrong without a good key

Without keys, React matches the items of a list by position: the first new item with the first old one, and so on. That breaks as soon as items move. Take a shopping list where each row keeps its own note in state:

```jsx
function Row({ label }) {
  const [note, setNote] = useState("");

  return (
    <li>
      {label} <input value={note} onChange={(event) => setNote(event.target.value)} />
    </li>
  );
}

function ShoppingList() {
  const [items, setItems] = useState([
    { id: "m", label: "Milk" },
    { id: "b", label: "Bread" },
    { id: "e", label: "Eggs" },
  ]);

  return (
    <>
      <button onClick={() => setItems(items.slice(1))}>Remove the first item</button>
      <ul>
        {items.map((item, index) => (
          <Row key={index} label={item.label} />
        ))}
      </ul>
    </>
  );
}
```

Type "2 litres" next to Milk, then remove Milk. With `key={index}` React sees:

| Key | Before | After | What React does |
| --- | --- | --- | --- |
| `0` | Milk, note "2 litres" | Bread | Same key: keeps the row and its state, changes the label |
| `1` | Bread | Eggs | Same key: keeps the row, changes the label |
| `2` | Eggs | (gone) | Deletes this row and its state |

The screen now says **Bread: 2 litres**. The note stayed at position 0 while the items moved past it. Change one line to `key={item.id}` and React sees keys `m b e` before and `b e` after: it deletes the Milk row with its note, and Bread and Eggs keep their own state. That is what you meant.

A few rules follow:

- A key only has to be unique **among siblings**, not across the page.
- It must be **stable**: the same item gets the same key on every render. Take it from your data, not from `Math.random()`, which makes every row look new on every render and wipes its state.
- The index is fine only for lists that never reorder, filter or insert.
- React always stores keys as strings, so `key={1}` becomes `"1"`.
- `key` is not passed to your component: inside `Row`, `props.key` is `undefined`. If the row needs the id, pass it again under another name, such as `id={item.id}`.
- Changing a key on purpose resets a component: `<Profile key={userId} />` starts fresh whenever `userId` changes.

How React does this matching, fiber by fiber, is the subject of the next chapter. In the [lab](/lab?scenario=keys) you can reorder a list and watch which boxes move.

## You made it: one last puzzle from older code

That was the dense part. Here is a small one to finish, because you will run into it in older projects: files that start with `import React from "react"` even though they never use `React`.

```jsx
import React from "react";

const greeting = <h1 className="title">Hello</h1>;
```

You now know where tags go, so the answer is short. Before React 17 (2020), the compiler turned every tag into a call to `React.createElement`:

```js
const greeting = React.createElement("h1", { className: "title" }, "Hello");
```

That compiled code names a variable called `React`, but the compiler did not import it for you. Without your own import, the page crashed with "React is not defined". React 17 switched to the `_jsx` calls you saw at the start of this chapter, and the compiler started writing that import itself. The manual `import React` became unnecessary, and you can delete it from any file that only had it for JSX.

And one more reason the tag says `className` and not `class`: JSX follows the DOM's JavaScript property names, and in JavaScript you write `element.className`, because early JavaScript did not allow reserved words like `class` as property names. `htmlFor` instead of `for` has the same story.

> **Remember:** a tag compiles to a call, the call returns a plain object called a React element, the symbol on it proves it is real, and keys give list items a name.

The next chapter follows those elements into React, where they become **fibers**.
