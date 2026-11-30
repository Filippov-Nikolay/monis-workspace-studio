import type { Accessory, AccessoryOption } from "@/lib/catalog";

interface OptionChipsProps {
  item: Accessory;
  /** Options that fit the current setup. */
  options: readonly AccessoryOption[];
  value: string;
  onChange: (optionId: string) => void;
}

/**
 * Segmented choice under an added accessory (screens, placement…): spans the
 * card's width in equal parts, so labels never wrap or spill out of the card.
 */
export function OptionChips({ item, options, value, onChange }: OptionChipsProps) {
  return (
    <div className="card-in mx-2 flex items-center gap-3 border-t border-green/15 px-1 pb-2.5 pt-2.5 lg:mx-3 lg:px-0 lg:pb-3">
      <span className="w-[4.5rem] shrink-0 text-xs font-medium text-ink-muted">{item.optionsLabel}</span>
      <div
        role="group"
        aria-label={`${item.optionsLabel} for ${item.name}`}
        className="grid min-w-0 flex-1 auto-cols-fr grid-flow-col gap-1 rounded-full bg-white/70 p-1 ring-1 ring-green/15"
      >
        {options.map((option) => {
          const active = option.id === value;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={active}
              // Digits alone ("2") are unclear to screen readers; name them in full.
              aria-label={/^\d+$/.test(option.label) ? option.fullName : undefined}
              onClick={() => onChange(option.id)}
              className={`h-8 touch-manipulation truncate whitespace-nowrap rounded-full px-2 text-[13px] font-semibold transition-[background-color,color,box-shadow] duration-200 ${
                active
                  ? "bg-green text-white shadow-[0_4px_10px_-4px_rgba(31,77,58,0.7)]"
                  : "text-ink-muted hover:bg-green-soft hover:text-green"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
