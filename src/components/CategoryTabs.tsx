import { useRef, type KeyboardEvent } from "react";
import type { Category } from "@/lib/catalog";

interface CategoryTabsProps {
  tabs: readonly { id: Category; label: string; count?: number }[];
  active: Category;
  onChange: (id: Category) => void;
  panelId: string;
}

export const tabId = (id: Category) => `tab-${id}`;

/** Segmented tabs with arrow-key support (WAI-ARIA tabs pattern). */
export function CategoryTabs({ tabs, active, onChange, panelId }: CategoryTabsProps) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  const onKeyDown = (e: KeyboardEvent) => {
    const index = tabs.findIndex((t) => t.id === active);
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
      className="grid grid-flow-col auto-cols-fr gap-1 rounded-full bg-tile p-1"
    >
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
            className={`flex h-10 touch-manipulation items-center justify-center gap-1.5 rounded-full px-2 sm:px-3 text-sm font-semibold transition-colors ${
              selected
                ? "bg-surface text-ink shadow-[0_1px_3px_rgba(40,30,20,0.12)]"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            {tab.label}
            {tab.count ? (
              <span
                className="flex h-5 min-w-5 items-center justify-center rounded-full bg-green px-1.5 text-[11px] leading-none text-white"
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
