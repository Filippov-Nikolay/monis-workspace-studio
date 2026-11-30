import type { Accessory, AccessoryOption } from "@/lib/catalog";

interface OptionChipsProps {
  item: Accessory;
  /** Options that fit the current setup. */
  options: readonly AccessoryOption[];
  value: string;
  onChange: (optionId: string) => void;
}

/** Small segmented choice under an added accessory: number of screens, PC placement… */
export function OptionChips({ item, options, value, onChange }: OptionChipsProps) {
  return (
    <div className="card-in flex items-center gap-3 px-2.5 pb-2.5 lg:pl-[136px] lg:pr-4">
      <span className="text-xs font-medium text-ink-muted">{item.optionsLabel}</span>
      <div role="group" aria-label={`${item.optionsLabel} for ${item.name}`} className="flex gap-1 rounded-full bg-surface/80 p-1 ring-1 ring-line">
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
              className={`h-8 min-w-9 touch-manipulation rounded-full px-3 text-[13px] font-semibold transition-[background-color,color,box-shadow] duration-200 ${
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
