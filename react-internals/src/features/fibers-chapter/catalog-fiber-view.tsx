import { cn } from "~/ui/cn";
import { CodeFrame } from "~/ui/code-block";
import { HighlightedCode } from "~/ui/highlighted-code";

import {
  CATALOG_FIBERS,
  type CatalogFiber,
  type CatalogFiberId,
  type CatalogField,
} from "./catalog-fibers";

export interface CatalogFiberViewProps {
  fiber: CatalogFiber;
  /** Hidden fibers still take up space, so the figure fits the largest one. */
  visible: boolean;
  onSelect: (id: CatalogFiberId) => void;
}

/** One fiber written out as the object React keeps, notes as comments. Pointers are clickable. */
export function CatalogFiberView({ fiber, visible, onSelect }: CatalogFiberViewProps) {
  return (
    <CodeFrame
      inert={!visible}
      className={cn(
        "col-start-1 row-start-1 max-w-[84ch] rounded-none border-0 bg-transparent px-4 whitespace-pre-wrap",
        !visible && "invisible",
      )}
    >
      <HighlightedCode code="const fiber = {" />
      {fiber.fields.map((item) => (
        <FieldLines key={item.name} field={item} onSelect={onSelect} />
      ))}
      <HighlightedCode code="};" />
    </CodeFrame>
  );
}

interface FieldLinesProps {
  field: CatalogField;
  onSelect: (id: CatalogFiberId) => void;
}

/** A field as `name: value,` with its note as a comment above. Wrapped lines hang under the text. */
function FieldLines({ field, onSelect }: FieldLinesProps) {
  const { value } = field;

  return (
    <span className="block pl-[2ch]">
      {field.note ? (
        <span className="mt-2 block pl-[3ch] indent-[-3ch]">
          <HighlightedCode code={`// ${field.note}`} />
        </span>
      ) : null}
      <span className="block pl-[2ch] indent-[-2ch]">
        {/* Highlighted alone, a key has no object around it, so it gets the property color here. */}
        <code className="th-property">{field.name}</code>
        <HighlightedCode code=": " />
        {value.kind === "fiber" ? (
          <>
            <PointerLink id={value.id} onSelect={onSelect} />
            <HighlightedCode code="," />
          </>
        ) : (
          <HighlightedCode code={`${value.kind === "code" ? value.text : "null"},`} />
        )}
      </span>
    </span>
  );
}

interface PointerLinkProps {
  id: CatalogFiberId;
  onSelect: (id: CatalogFiberId) => void;
}

function PointerLink({ id, onSelect }: PointerLinkProps) {
  const target = CATALOG_FIBERS.find((item) => item.id === id);

  return (
    <button
      type="button"
      onClick={() => onSelect(id)}
      className="text-pkg-reconciler underline decoration-dotted underline-offset-2 hover:decoration-solid"
    >
      {target?.label ?? id}
    </button>
  );
}
