/* eslint-disable @next/next/no-img-element -- local vector thumbnails */
import type { ReactNode } from "react";
import type { Product } from "@/lib/catalog";
import { CheckIcon, PlusIcon } from "./icons";

interface ProductCardProps {
  product: Product;
  selected: boolean;
  /** `select` = pick one of many (desk, chair). `toggle` = add / remove (accessories). */
  mode: "select" | "toggle";
  /** Phone layout: `tile` for a short list (3 across), `row` for longer ones. Desktop is always a row. */
  layout?: "tile" | "row";
  /** Compact desktop row for long lists: smaller thumbnail, one-line detail. */
  dense?: boolean;
  onActivate: (id: string) => void;
  /** Short fact line under the description, e.g. a desk's available lengths. */
  meta?: string;
  /** Why this item can't go into the current setup (desk / screens), if it can't. */
  unavailable?: string | null;
  /** Extra controls under the card (option picker). */
  children?: ReactNode;
}

/** Selection mark: shape + icon + (on wide screens) a word, so it reads without colour. */
function Mark({
  selected,
  mode,
  layout,
  blocked,
}: {
  selected: boolean;
  mode: ProductCardProps["mode"];
  layout: "tile" | "row";
  blocked: boolean;
}) {
  const label = blocked
    ? "Doesn't fit"
    : mode === "toggle"
      ? selected
        ? "Added"
        : "Add"
      : selected
        ? "Selected"
        : "Select";
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center gap-1 rounded-full border text-xs font-semibold transition-[background-color,border-color,color] duration-200 lg:h-8 lg:min-w-[5.75rem] lg:px-3 ${
        layout === "tile" ? "max-lg:absolute max-lg:right-2 max-lg:top-2 max-lg:size-6" : "max-lg:size-7"
      } ${
        blocked
          ? "border-dashed border-ink/20 bg-transparent text-ink/40"
          : selected
            ? "border-accent bg-accent text-white"
            : "border-ink/15 bg-surface text-ink-muted group-hover:border-accent group-hover:bg-accent-soft group-hover:text-accent"
      }`}
    >
      {blocked ? null : selected ? (
        <CheckIcon className="size-3.5 lg:size-3" />
      ) : mode === "toggle" ? (
        <PlusIcon className="size-3.5 transition-transform duration-200 group-hover:rotate-90 lg:size-3" />
      ) : null}
      <span className="hidden lg:inline">{label}</span>
    </span>
  );
}

/** One card, one main action: select this item, or add / remove it. */
export function ProductCard({
  product,
  selected,
  mode,
  layout = "tile",
  dense = false,
  onActivate,
  unavailable = null,
  meta,
  children,
}: ProductCardProps) {
  const tile = layout === "tile";
  // Not addable right now; an item already chosen can still be removed.
  const blocked = Boolean(unavailable) && !selected;
  const noteId = `${product.id}-unavailable`;
  return (
    // The outer box never moves and owns the hover; only the inner card lifts.
    // Lifting the hovered element itself made it slip out from under a cursor
    // resting on its edge, so hover flickered on and off endlessly.
    <div className={`relative w-full ${blocked ? "" : "group"}`}>
    <div
      className={`rounded-[20px] border transition-[transform,box-shadow,border-color,background-color] duration-200 ease-out group-hover:-translate-y-0.5 ${
        selected
          ? "border-accent bg-accent-soft/60 shadow-[inset_0_0_0_1px_var(--color-accent)] group-hover:shadow-[inset_0_0_0_1px_var(--color-accent),0_14px_30px_-16px_rgba(86,107,54,0.35)]"
          : "border-line bg-surface group-hover:border-ink/30 group-hover:bg-white group-hover:shadow-[0_14px_30px_-16px_rgba(38,38,36,0.25)]"
      }`}
    >
      <button
        type="button"
        aria-pressed={selected}
        aria-disabled={blocked || undefined}
        aria-describedby={unavailable ? noteId : undefined}
        onClick={() => !blocked && onActivate(product.id)}
        className={`flex w-full touch-manipulation rounded-[20px] p-1.5 text-left transition-transform duration-150 active:scale-[0.985] lg:items-center lg:gap-4 lg:p-2 lg:pr-4 ${dense ? "lg:gap-3 lg:p-1.5 lg:pr-3" : ""} ${
          tile ? "max-lg:flex-col" : "max-lg:items-center max-lg:gap-3 max-lg:pr-3"
        }`}
      >
        <span
          className={`flex shrink-0 items-center justify-center overflow-hidden rounded-[14px] transition-colors duration-200 ${dense ? "lg:h-16 lg:w-[88px]" : "lg:h-[84px] lg:w-[116px]"} ${
            tile ? "max-lg:aspect-[3/2] max-lg:w-full" : "max-lg:h-14 max-lg:w-[76px]"
          } ${selected ? "bg-tile-selected" : "bg-tile group-hover:bg-tile-hover"} ${blocked ? "opacity-50 grayscale" : ""}`}
        >
          <img
            src={product.thumbnail}
            alt=""
            draggable={false}
            className="h-[78%] w-[84%] object-contain transition-transform duration-300 ease-out group-hover:scale-[1.08]"
          />
        </span>

        <span className={`flex min-w-0 flex-1 flex-col ${tile ? "max-lg:px-1 max-lg:pb-1 max-lg:pt-2" : ""}`}>
          <span className={`text-[13px] font-semibold leading-tight text-ink ${dense ? "lg:text-sm" : "lg:text-[15px]"}`}>
            {product.name}
          </span>
          <span
            className={`mt-1 text-[13px] leading-snug text-ink-muted ${tile ? "hidden lg:block" : "max-lg:text-xs"} ${dense ? "lg:mt-0.5 lg:truncate lg:text-xs" : ""}`}
          >
            {product.detail}
          </span>
          {meta && (
            // Phone tiles stay short; their sizes are shown by the size picker under the list.
            <span className={`mt-1 text-[11px] font-semibold tracking-wide text-ink-muted/80 lg:text-xs ${tile ? "hidden lg:block" : ""}`}>
              {meta}
            </span>
          )}
        </span>

        <Mark selected={selected} mode={mode} layout={layout} blocked={blocked} />
      </button>
      {unavailable && (
        <p
          id={noteId}
          className="mx-2 border-t border-ink/10 px-1 pb-2.5 pt-2 text-xs leading-snug text-ink-muted lg:mx-3 lg:px-0"
        >
          {selected ? "Not in your setup right now. " : ""}
          {unavailable}
        </p>
      )}
      {children}
    </div>
    </div>
  );
}
