## UI is a function of state

React asks you for one thing: a function that takes the current state and returns what the screen should look like. You never write "change this label" or "remove that row". When state changes, React calls your function again, gets a new description, and works out the changes itself.

```jsx
function App() {
  const [count, setCount] = useState(0);

  return (
    <main>
      <Title />
      <Count count={count} />
      <Footer />
    </main>
  );
}
```

Press the button and watch which components run again:

<!-- widget:rerender text -->

A few things to notice:

- **Every child of `App` runs again**, even `Title` and `Footer`, which take no props and render the same thing every time. When a component's state changes, React re-renders it and its whole subtree by default.
- **The screen barely changes.** Re-rendering means calling functions and comparing their results. React only touches the DOM where the result differs, here one text node inside `Count`.
- **`memo` lets a component opt out.** Turn on the switch: `Title` and `Footer` now keep their old output, because their props did not change.

## Re-rendering is the default, skipping is the optimization

This model is simple to reason about: the screen is always what your function returns for the current state, so it can never drift out of sync with it. The price is work. Each render calls your components, builds new elements, and compares them with the previous ones. For a small tree that is cheap. For a large one, or a slow component, it adds up.

So React's performance tools are all ways to skip work you can prove is unnecessary:

| Tool                                     | What it skips                                                    |
| ---------------------------------------- | ---------------------------------------------------------------- |
| `memo(Component)`                        | rendering a component whose props are the same as last time      |
| `useMemo(fn, deps)`                      | recomputing a value whose inputs did not change                  |
| `useCallback(fn, deps)`                  | creating a new function, so a memoized child's props stay equal  |
| `shouldComponentUpdate`, `PureComponent` | the class versions of `memo`                                     |
| keeping state low in the tree            | re-rendering parts of the tree that never read that state       |
| the React Compiler                       | all of the above, inserted automatically at build time           |

All of them rely on the same rule: React compares values with `Object.is`, so "the same" means the same object, not an equal one. That is why state is never mutated in place. A new object is how you tell React something changed.

## A function has nowhere to keep state

A class component is an object. Its state lives inside it, on `this.state`, and the instance stays alive between renders, so the state is simply still there:

```jsx
class Counter extends Component {
  state = { count: 0 };

  render() {
    return (
      <button onClick={() => this.setState({ count: this.state.count + 1 })}>
        {this.state.count}
      </button>
    );
  }
}
```

A function component is just a function. Every render is a new call, and its local variables disappear when the call returns. Written as a function, the counter needs its state to live somewhere **outside** the function, and to be handed back on every call:

```jsx
function Counter() {
  const [count, setCount] = useState(0);

  return <button onClick={() => setCount(count + 1)}>{count}</button>;
}
```

`useState(0)` is that hand-back. The `0` is only used on the first render; after that, React returns the value it kept for this component. Where React keeps it, and how one call finds its own value among many, is what the Fibers and Hooks chapters are about. The short answer: on a long-lived object React creates for each component, called a fiber.

This flips the object-oriented picture. In a class, the object owns its state and changes it. In a function component, React owns the state, and your function only reads a snapshot of it and asks for changes.

## Why functions replaced classes

Hooks arrived in React 16.8, and function components became the default way to write React. Classes still work, but React's newer features are built for functions. The reasons:

- **Reusing stateful logic.** A class can't share its lifecycle logic with another class except by wrapping it in another component (higher-order components, render props), which nests the tree deeper and deeper. A custom hook is a plain function that any component can call.
- **Related code stayed apart.** In a class, setting up a subscription goes in `componentDidMount`, updating it in `componentDidUpdate`, and removing it in `componentWillUnmount`. One `useEffect` keeps all three together.
- **`this` is easy to get wrong.** Event handlers had to be bound, and `this.props` always holds the latest props, so a callback that runs later can read props from a different render than the one it was created in. A function component's variables belong to the render that created them.
- **Functions are easier to optimize.** A function's inputs and outputs are explicit, which is what makes tools like the React Compiler possible.

## Where this guide goes from here

Everything in the following chapters follows from these two ideas: describe the screen from state, and keep the state outside the function.

- **JSX** is how you write the description.
- **Fibers** and **Trees** are where React keeps everything between renders, and how it walks it.
- **Lifecycle** names the moments a component lives through.
- **Hooks** and the **Dispatcher** show how a function finds its state again on every call.

> **Remember:** React re-runs your components whenever state changes and figures out the DOM changes itself. Skipping that work is the optimization, not the default. Because a function can't remember anything, React keeps the state for it and hands it back on each call.
