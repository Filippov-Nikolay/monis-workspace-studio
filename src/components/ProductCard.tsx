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

/** Selection mark: shape + icon + (on wide screens) a word, so it reads without colour. */
function Mark({ selected, mode }: { selected: boolean; mode: ProductCardProps["mode"] }) {
  const label = mode === "toggle" ? (selected ? "Added" : "Add") : selected ? "Selected" : "Select";
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center gap-1 rounded-full border text-xs font-semibold transition-colors duration-200 max-lg:absolute max-lg:right-2 max-lg:top-2 max-lg:size-6 lg:h-8 lg:min-w-[5.75rem] lg:px-3 ${
        selected
          ? "border-green bg-green text-white"
          : "border-ink/15 bg-surface text-ink-muted group-hover:border-ink/35 group-hover:text-ink"
      }`}
    >
      {selected ? (
        <CheckIcon className="size-3.5 lg:size-3" />
      ) : mode === "toggle" ? (
        <PlusIcon className="size-3.5 lg:size-3" />
      ) : null}
      <span className="hidden lg:inline">{label}</span>
    </span>
  );
}

/** One card, one action: select this item, or add / remove it. */
export function ProductCard({ product, selected, mode, onActivate }: ProductCardProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onActivate(product.id)}
      className={`group relative flex w-full touch-manipulation rounded-[20px] border p-1.5 text-left transition-[background-color,border-color,box-shadow] duration-200 max-lg:flex-col lg:items-center lg:gap-4 lg:p-2 lg:pr-4 ${
        selected
          ? "border-green bg-green-soft/60 shadow-[inset_0_0_0_1px_var(--color-green)]"
          : "border-line bg-surface hover:border-ink/25 hover:bg-white"
      }`}
    >
      <span
        className={`flex shrink-0 items-center justify-center rounded-[14px] transition-colors duration-200 max-lg:aspect-[3/2] max-lg:w-full lg:h-[84px] lg:w-[116px] ${
          selected ? "bg-[#d5e3d8]" : "bg-tile"
        }`}
      >
        <img
          src={product.thumbnail}
          alt=""
          draggable={false}
          className="h-[70%] w-[74%] object-contain lg:h-[74%] lg:w-[80%]"
        />
      </span>

      <span className="flex min-w-0 flex-1 flex-col px-1 pb-1 pt-2 lg:p-0">
        <span className="text-[13px] font-semibold leading-tight text-ink lg:text-[15px]">
          {product.name}
        </span>
        <span className="mt-1 hidden text-[13px] leading-snug text-ink-muted lg:block">
          {product.detail}
        </span>
      </span>

      <Mark selected={selected} mode={mode} />
    </button>
  );
}
