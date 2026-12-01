import type { Accessory } from "@/lib/catalog";
import type { OptionChoice } from "@/lib/workspace-config";

interface OptionChipsProps {
  item: Accessory;
  choices: readonly OptionChoice[];
  value: string;
  onChange: (optionId: string) => void;
}

/**
 * Segmented choice under an added accessory (screens, mount, placement…).
 * Spans the card in equal parts so labels never wrap. Options that don't fit
 * the setup stay visible but disabled, with the reason spelled out underneath.
 */
export function OptionChips({ item, choices, value, onChange }: OptionChipsProps) {
  const blocked = choices.filter((c) => c.reason);
  const noteId = `${item.id}-fit-note`;
  return (
    <div className="card-in mx-2 border-t border-accent/15 px-1 pb-2.5 pt-2.5 lg:mx-3 lg:px-0 lg:pb-3">
      {/* Phones: label above, so the choices get the full width and never truncate. */}
      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
        <span className="shrink-0 text-xs font-medium text-ink-muted sm:w-[4.5rem]">{item.optionsLabel}</span>
        <div
          role="group"
          aria-label={`${item.optionsLabel} for ${item.name}`}
          aria-describedby={blocked.length ? noteId : undefined}
          className="grid min-w-0 auto-cols-fr grid-flow-col gap-1 rounded-full bg-white/70 p-1 ring-1 ring-accent/15 sm:flex-1"
        >
          {choices.map(({ option, reason }) => {
            const active = option.id === value;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                disabled={Boolean(reason)}
                title={reason ?? (option.swatch ? option.label : undefined)}
                // Digits alone ("2") and colour swatches need a spoken name.
                aria-label={/^\d+$/.test(option.label) || option.swatch ? option.fullName : undefined}
                onClick={() => onChange(option.id)}
                className={`h-8 touch-manipulation truncate whitespace-nowrap rounded-full px-2 text-[13px] font-semibold transition-[background-color,color,box-shadow] duration-200 disabled:cursor-not-allowed disabled:text-ink/30 disabled:line-through disabled:decoration-ink/25 ${
                  active
                    ? "bg-accent text-white shadow-[0_4px_10px_-4px_rgba(86,107,54,0.7)]"
                    : "text-ink-muted enabled:hover:bg-accent-soft enabled:hover:text-accent"
                }`}
              >
                {option.swatch ? (
                  // Colour choice: a swatch, ringed in white when chosen.
                  <span
                    aria-hidden="true"
                    className={`mx-auto block size-5 rounded-full shadow-[inset_0_0_0_1px_rgba(0,0,0,0.12)] ${
                      active ? "ring-2 ring-white" : ""
                    }`}
                    style={{ background: option.swatch }}
                  />
                ) : (
                  option.label
                )}
              </button>
            );
          })}
        </div>
      </div>
      {blocked.length > 0 && (
        <p id={noteId} className="mt-2 text-xs leading-snug text-ink-muted lg:pl-[5.25rem]">
          {blocked.map(({ option, reason }) => `${option.label}: ${reason}`).join(" · ")}
        </p>
      )}
    </div>
  );
}
