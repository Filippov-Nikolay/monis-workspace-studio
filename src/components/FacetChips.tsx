import type { Accessory } from "@/lib/catalog";
import type { OptionChoice } from "@/lib/workspace-config";

interface FacetChipsProps {
  item: Accessory;
  choices: readonly OptionChoice[];
  value: string;
  onChange: (optionId: string) => void;
}

/**
 * One chip row per facet (e.g. a floor light's side and colour). Picking a
 * value switches to the option that differs from the current one only in that
 * facet; values whose combination doesn't fit are disabled with the reason.
 */
export function FacetChips({ item, choices, value, onChange }: FacetChipsProps) {
  const current = choices.find((c) => c.option.id === value)?.option;
  if (!item.facets || !current?.facets) return null;

  return (
    <div className="card-in mx-2 flex flex-col gap-2 border-t border-accent/15 px-1 pb-2.5 pt-2.5 lg:mx-3 lg:px-0 lg:pb-3">
      {item.facets.map((facet) => {
        const cells = facet.values.flatMap((v) => {
          const target = { ...current.facets, [facet.id]: v.id };
          const choice = choices.find((c) =>
            Object.entries(target).every(([k, val]) => c.option.facets?.[k] === val),
          );
          return choice ? [{ value: v, choice }] : [];
        });
        if (cells.length < 2) return null;
        return (
          <div key={facet.id} className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
            <span className="shrink-0 text-xs font-medium text-ink-muted sm:w-[4.5rem]">{facet.label}</span>
            <div
              role="group"
              aria-label={`${facet.label} for ${item.name}`}
              className="grid min-w-0 auto-cols-fr grid-flow-col gap-1 rounded-full bg-white/70 p-1 ring-1 ring-accent/15 sm:flex-1"
            >
              {cells.map(({ value: v, choice }) => {
                const active = current.facets?.[facet.id] === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    aria-pressed={active}
                    disabled={Boolean(choice.reason)}
                    title={choice.reason ?? (v.swatch ? v.label : undefined)}
                    aria-label={v.swatch ? `${facet.label}: ${v.label}` : undefined}
                    onClick={() => onChange(choice.option.id)}
                    className={`h-8 touch-manipulation truncate whitespace-nowrap rounded-full px-2 text-[13px] font-semibold transition-[background-color,color,box-shadow] duration-200 disabled:cursor-not-allowed disabled:text-ink/30 disabled:line-through ${
                      active
                        ? "bg-accent text-white shadow-[0_4px_10px_-4px_rgba(86,107,54,0.7)]"
                        : "text-ink-muted enabled:hover:bg-accent-soft enabled:hover:text-accent"
                    }`}
                  >
                    {v.swatch ? (
                      <span
                        aria-hidden="true"
                        className={`mx-auto block size-5 rounded-full shadow-[inset_0_0_0_1px_rgba(0,0,0,0.12)] ${
                          active ? "ring-2 ring-white" : ""
                        }`}
                        style={{ background: v.swatch }}
                      />
                    ) : (
                      v.label
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
