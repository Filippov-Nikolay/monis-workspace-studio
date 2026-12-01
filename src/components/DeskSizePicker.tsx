import { deskLengthCm, deskSizes, fitDeskSize, getDesk, sizedDesk } from "@/lib/catalog";

interface DeskSizePickerProps {
  deskId: string;
  value: string;
  onChange: (size: string) => void;
  /** `card`: inside the selected desk's card (desktop); `standalone`: under the list (phones). */
  variant?: "card" | "standalone";
  className?: string;
}

/** "155–175 cm · 2 sizes" / "145 cm · one size" for a desk card. */
export function deskLengthsLabel(deskId: string) {
  const desk = getDesk(deskId);
  const cms = deskSizes(desk).map((s) => deskLengthCm(sizedDesk(desk, s.id)));
  return cms.length === 1 ? `${cms[0]} cm · one size` : `${cms[0]}–${cms[cms.length - 1]} cm · ${cms.length} sizes`;
}

/**
 * Length of the chosen desk, offering only the sizes that desk is made in,
 * each with its real length in cm. One-size desks just state their length.
 */
export function DeskSizePicker({ deskId, value, onChange, variant = "standalone", className = "" }: DeskSizePickerProps) {
  const desk = getDesk(deskId);
  const sizes = deskSizes(desk);
  if (sizes.length < 2)
    return (
      <p
        className={`card-in text-xs text-ink-muted ${
          variant === "card"
            ? "mx-3 border-t border-accent/15 py-2.5"
            : "mt-3 rounded-[20px] border border-dashed border-line px-4 py-3"
        } ${className}`}
      >
        The {desk.name} comes in one size: {deskLengthCm(desk)} cm.
      </p>
    );
  const current = fitDeskSize(desk, value).id;
  return (
    <div
      className={`card-in flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3 ${
        variant === "card"
          ? "mx-3 border-t border-accent/15 pb-3 pt-2.5"
          : "mt-3 rounded-[20px] border border-line bg-surface p-3"
      } ${className}`}
    >
      <span className="shrink-0 text-xs font-medium text-ink-muted sm:w-[5.5rem]">
        Size of the <span className="whitespace-nowrap">{desk.name.split(" ")[0]} desk</span>
      </span>
      <div
        role="group"
        aria-label={`Size of the ${desk.name}`}
        className={`grid min-w-0 auto-cols-fr grid-flow-col gap-1 rounded-full p-1 sm:flex-1 ${variant === "card" ? "bg-white/70 ring-1 ring-accent/15" : "bg-tile"}`}
      >
        {sizes.map((size) => {
          const active = size.id === current;
          const cm = deskLengthCm(sizedDesk(desk, size.id));
          return (
            <button
              key={size.id}
              type="button"
              aria-pressed={active}
              aria-label={`${size.label}, ${cm} cm long`}
              onClick={() => onChange(size.id)}
              className={`flex h-10 touch-manipulation flex-col items-center justify-center rounded-full px-2 leading-none transition-[background-color,color,box-shadow] duration-200 ${
                active
                  ? "bg-accent text-white shadow-[0_4px_10px_-4px_rgba(86,107,54,0.7)]"
                  : "text-ink-muted hover:bg-surface hover:text-accent"
              }`}
            >
              <span className="text-[13px] font-semibold">{size.label}</span>
              <span className={`mt-0.5 text-[10px] ${active ? "text-white/80" : "text-ink-muted/80"}`}>{cm} cm</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
