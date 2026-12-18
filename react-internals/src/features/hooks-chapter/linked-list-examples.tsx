import { LinkedListFigure } from "./linked-list-figure";

/** A plain linked list first, then the same shape holding Counter's hooks. */
export function LinkedListExamples() {
  return (
    <figure className="border-line bg-panel flex flex-col gap-5 rounded-xl border p-4">
      <div className="flex flex-col gap-2">
        <p className="text-muted-foreground text-sm">
          Any linked list: three objects, each pointing to the next.
        </p>
        <LinkedListFigure
          head="first"
          nodes={[
            { caption: "object 1", fields: [["value", '"a"']] },
            { caption: "object 2", fields: [["value", '"b"']] },
            { caption: "object 3", fields: [["value", '"c"']] },
          ]}
        />
      </div>
      <div className="border-line flex flex-col gap-2 border-t pt-4">
        <p className="text-muted-foreground text-sm">
          Counter's hooks: the same shape, starting at the fiber.
        </p>
        <LinkedListFigure
          head="fiber.memoizedState"
          direction="column"
          nodes={[
            {
              caption: "#0 useState(0)",
              fields: [
                ["memoizedState", "0"],
                ["queue", "{…}"],
              ],
            },
            { caption: "#1 useRef(null)", fields: [["memoizedState", "{ current }"]] },
            { caption: "#2 useEffect", fields: [["memoizedState", "Effect {…}"]] },
          ]}
        />
      </div>
    </figure>
  );
}
