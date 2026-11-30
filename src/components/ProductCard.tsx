/* eslint-disable @next/next/no-img-element -- local vector thumbnails */
import type { Product } from "@/lib/catalog";
import { CheckIcon, PlusIcon } from "./icons";

interface ProductCardProps {
  product: Product;
  selected: boolean;
  /** `select` = pick one of many (desk, chair). `toggle` = add / remove (accessories). */
  mode: "select" | "toggle";
  onActivate: (id: string) => void;
}

/** One card, one action: select this item, or add / remove it. */
export function ProductCard({ product, selected, mode, onActivate }: ProductCardProps) {
  const status =
    mode === "toggle" ? (selected ? "Added" : "Add") : selected ? "Selected" : "Select";

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onActivate(product.id)}
      className={`group relative flex w-full touch-manipulation flex-col rounded-2xl border bg-surface p-1.5 text-left transition-[box-shadow,border-color,transform] duration-200 active:scale-[0.98] sm:p-2 ${
        selected
          ? "border-green shadow-[0_0_0_1.5px_var(--color-green)]"
          : "border-line hover:border-ink/25"
      }`}
    >
      <span
        className={`relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl transition-colors ${
          selected ? "bg-green-soft" : "bg-tile"
        }`}
      >
        <img
          src={product.thumbnail}
          alt=""
          draggable={false}
          className="h-[72%] w-[78%] object-contain drop-shadow-[0_6px_8px_rgba(60,40,20,0.08)]"
        />
        {/* Selection mark: shape + icon, readable without colour. */}
        <span
          aria-hidden="true"
          className={`absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-full border transition-colors sm:right-2 sm:top-2 ${
            selected
              ? "border-green bg-green text-white"
              : "border-ink/20 bg-surface/80 text-ink/50"
          }`}
        >
          {selected ? (
            <CheckIcon className="size-3.5" />
          ) : mode === "toggle" ? (
            <PlusIcon className="size-3.5" />
          ) : null}
        </span>
      </span>

      <span className="flex flex-1 flex-col px-1 pb-1 pt-2 sm:px-1.5 sm:pt-2.5">
        <span className="text-[13px] font-semibold leading-tight text-ink sm:text-sm">
          {product.name}
        </span>
        <span className="mt-0.5 hidden text-xs leading-snug text-ink-muted sm:block">
          {product.detail}
        </span>
        <span
          className={`mt-2 hidden text-xs font-semibold sm:inline-flex sm:items-center sm:gap-1 ${
            selected ? "text-green" : "text-ink-muted"
          }`}
        >
          {selected && <CheckIcon className="size-3" />}
          {status}
        </span>
      </span>
    </button>
  );
}
