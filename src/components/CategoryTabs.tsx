import { useRef, type KeyboardEvent } from "react";
import type { Category } from "@/lib/catalog";

interface CategoryTabsProps {
  tabs: readonly { id: Category; label: string; count?: number }[];
  active: Category;
  onChange: (id: Category) => void;
  panelId: string;
}

export const tabId = (id: Category) => `tab-${id}`;

/** Segmented tabs with a sliding indicator and arrow-key support (WAI-ARIA tabs pattern). */
export function CategoryTabs({ tabs, active, onChange, panelId }: CategoryTabsProps) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const index = Math.max(0, tabs.findIndex((t) => t.id === active));

  const onKeyDown = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    let next = index;
    if (step) next = (index + step + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    else return;
    e.preventDefault();
    onChange(tabs[next].id);
    refs.current[tabs[next].id]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label="Product categories"
      onKeyDown={onKeyDown}
      className="relative grid rounded-full bg-tile p-1"
      // Strictly equal columns: the sliding pill assumes every tab is 1/n wide.
      style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
    >
      {/* One pill that slides between tabs instead of each tab repainting. */}
      <span
        aria-hidden="true"
        className="tab-indicator absolute inset-y-1 left-1 rounded-full bg-surface shadow-[0_1px_2px_rgba(38,38,36,0.08),0_4px_12px_-4px_rgba(38,38,36,0.18)]"
        style={{
          width: `calc((100% - 0.5rem) / ${tabs.length})`,
          transform: `translateX(${index * 100}%)`,
        }}
      />
      {tabs.map((tab) => {
        const selected = tab.id === active;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              refs.current[tab.id] = el;
            }}
            id={tabId(tab.id)}
            role="tab"
            type="button"
            aria-selected={selected}
            aria-controls={panelId}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            className={`relative z-10 flex h-10 touch-manipulation items-center justify-center gap-1.5 rounded-full px-2 text-sm font-semibold transition-[color,background-color] duration-200 sm:px-3 ${
              selected ? "text-ink" : "text-ink-muted hover:bg-surface/55 hover:text-ink"
            }`}
          >
            {tab.label}
            {tab.count ? (
              <span
                className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[11px] leading-none text-white"
                aria-label={`${tab.count} added`}
              >
                {tab.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
