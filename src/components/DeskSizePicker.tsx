import { DESK_SIZES, deskLengthCm, getDesk, sizedDesk } from "@/lib/catalog";

interface DeskSizePickerProps {
  deskId: string;
  value: string;
  onChange: (size: string) => void;
}

/** Length of the chosen desk: Standard / XL / XXL, each with its real length in cm. */
export function DeskSizePicker({ deskId, value, onChange }: DeskSizePickerProps) {
  const desk = getDesk(deskId);
  return (
    <div className="card-in mt-3 flex flex-col gap-2 rounded-[20px] border border-line bg-surface p-3 sm:flex-row sm:items-center sm:gap-3 lg:mt-3">
      <span className="shrink-0 text-xs font-medium text-ink-muted sm:w-[5.5rem]">
        Size of the <span className="whitespace-nowrap">{desk.name.split(" ")[0]} desk</span>
      </span>
      <div
        role="group"
        aria-label={`Size of the ${desk.name}`}
        className="grid min-w-0 auto-cols-fr grid-flow-col gap-1 rounded-full bg-tile p-1 sm:flex-1"
      >
        {DESK_SIZES.map((size) => {
          const active = size.id === value;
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
                  ? "bg-green text-white shadow-[0_4px_10px_-4px_rgba(31,77,58,0.7)]"
                  : "text-ink-muted hover:bg-surface hover:text-green"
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
