"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import type { Accessory } from "@/lib/catalog";
import type { OptionChoice } from "@/lib/workspace-config";
import { CheckIcon } from "./icons";

interface OptionSelectProps {
  item: Accessory;
  choices: readonly OptionChoice[];
  value: string;
  onChange: (optionId: string) => void;
}

/**
 * Grouped dropdown for accessories with two facets (a monitor arm: mount × layout),
 * styled like the rest of the studio. Groups are the first facet, entries the
 * second; combinations that don't fit stay listed but disabled, with the reason.
 * Keyboard follows the WAI-ARIA listbox pattern.
 */
export function OptionSelect({ item, choices, value, onChange }: OptionSelectProps) {
  const [groupFacet, entryFacet] = item.facets ?? [];
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState(value);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<CSSProperties>({});
  // Phones get a bottom sheet instead of a dropdown: the sticky scene covers the
  // top of the screen, so a list anchored to the button has nowhere good to go.
  const [sheet, setSheet] = useState(false);

  // The list is portalled to <body> with fixed positioning, so neither the
  // scrolling panel nor the cards below can clip or cover it. It opens upwards
  // when there is more room above, and follows the button on scroll / resize.
  useLayoutEffect(() => {
    if (!open) return;
    const update = () => {
      if (window.matchMedia("(max-width: 639px)").matches) {
        setSheet(true);
        setPlace({ position: "fixed", left: 8, right: 8, bottom: "max(8px, env(safe-area-inset-bottom))", maxHeight: "70svh" });
        return;
      }
      setSheet(false);
      const r = buttonRef.current?.getBoundingClientRect();
      if (!r) return;
      const below = window.innerHeight - r.bottom - 12;
      const above = r.top - 12;
      const down = below >= 260 || below >= above;
      setPlace({
        position: "fixed",
        left: r.left,
        width: r.width,
        maxHeight: Math.min(360, down ? below : above),
        ...(down ? { top: r.bottom + 6 } : { bottom: window.innerHeight - r.top + 6 }),
      });
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [open]);

  // Close on a click / tap outside (the button's card and the list itself count as inside).
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!rootRef.current?.contains(t) && !listRef.current?.contains(t)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  // Keep the highlighted option in view while moving with the keyboard. Only the
  // list scrolls — scrollIntoView would also scroll the page and shift the anchor.
  useEffect(() => {
    const list = listRef.current;
    const el = list?.querySelector<HTMLElement>(`[data-value="${activeId}"]`);
    if (!open || !list || !el) return;
    if (el.offsetTop < list.scrollTop + 8) list.scrollTop = el.offsetTop - 8;
    else if (el.offsetTop + el.offsetHeight > list.scrollTop + list.clientHeight - 8)
      list.scrollTop = el.offsetTop + el.offsetHeight - list.clientHeight + 8;
  }, [open, activeId]);

  if (!groupFacet || !entryFacet) return null;

  const entryOf = (c: OptionChoice) => entryFacet.values.find((v) => v.id === c.option.facets?.[entryFacet.id]);
  const groupOf = (c: OptionChoice) => groupFacet.values.find((v) => v.id === c.option.facets?.[groupFacet.id]);
  const groups = groupFacet.values
    .map((group) => {
      const entries = choices.filter((c) => c.option.facets?.[groupFacet.id] === group.id);
      // A whole group failing for one reason (no clamp edge) says it once, on the group.
      const groupReason =
        entries.length > 0 && entries.every((c) => c.reason && c.reason === entries[0].reason) ? entries[0].reason : null;
      return { group, entries, groupReason };
    })
    .filter((g) => g.entries.length > 0);
  const enabled = choices.filter((c) => !c.reason).map((c) => c.option.id);
  const current = choices.find((c) => c.option.id === value);

  const openList = () => {
    setActiveId(enabled.includes(value) ? value : (enabled[0] ?? value));
    setOpen(true);
  };
  const choose = (id: string) => {
    onChange(id);
    setOpen(false);
    buttonRef.current?.focus();
  };
  const move = (step: number) => {
    const i = enabled.indexOf(activeId);
    setActiveId(enabled[(i + step + enabled.length) % enabled.length]);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openList();
      }
      return;
    }
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        move(1);
        break;
      case "ArrowUp":
        e.preventDefault();
        move(-1);
        break;
      case "Home":
        e.preventDefault();
        setActiveId(enabled[0]);
        break;
      case "End":
        e.preventDefault();
        setActiveId(enabled[enabled.length - 1]);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        choose(activeId);
        break;
      case "Escape":
        e.preventDefault();
        setOpen(false);
        break;
      case "Tab":
        setOpen(false);
        break;
    }
  };

  const labelId = `${uid}-label`;
  const listId = `${uid}-list`;
  const optionDomId = (id: string) => `${uid}-opt-${id}`;
  const currentGroup = current ? groupOf(current) : undefined;
  const currentEntry = current ? entryOf(current) : undefined;

  return (
    <div ref={rootRef} className="card-in relative mx-2 border-t border-accent/15 px-1 pb-3 pt-2.5 lg:mx-3 lg:px-0">
      <span id={labelId} className="mb-1.5 block text-xs font-medium text-ink-muted">
        {groupFacet.label} &amp; {entryFacet.label.toLowerCase()}
      </span>
      <button
        ref={buttonRef}
        id={`${item.id}-options`}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-labelledby={`${labelId} ${item.id}-options`}
        aria-activedescendant={open ? optionDomId(activeId) : undefined}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
        className={`flex h-12 w-full touch-manipulation items-center gap-3 rounded-2xl bg-white/85 pl-4 pr-3 text-left ring-1 transition-[box-shadow,background-color] duration-200 ${
          open ? "ring-2 ring-accent" : "ring-accent/20 hover:bg-white hover:ring-accent/45"
        }`}
      >
        <span className="min-w-0 flex-1 truncate text-sm">
          <span className="font-semibold text-ink">{currentGroup?.label}</span>
          <span className="text-ink-muted"> · {currentEntry?.hint}</span>
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className={`size-4 shrink-0 text-accent transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          fill="none"
        >
          <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && sheet && createPortal(
        <div aria-hidden="true" className="sheet-backdrop fixed inset-0 z-[99] bg-ink/30" onClick={() => setOpen(false)} />,
        document.body,
      )}
      {open && createPortal(
        <div
          ref={listRef}
          id={listId}
          role="listbox"
          aria-labelledby={labelId}
          style={place}
          className={`z-[100] overflow-y-auto overscroll-contain bg-surface p-1.5 ring-1 ring-line ${
            sheet
              ? "sheet-in rounded-3xl p-2 shadow-[0_-12px_40px_-12px_rgba(38,38,36,0.4)]"
              : "dropdown-in rounded-2xl shadow-[0_24px_48px_-20px_rgba(38,38,36,0.45),0_2px_6px_rgba(38,38,36,0.08)]"
          }`}
        >
          {sheet && (
            <div aria-hidden="true" className="sticky -top-2 z-10 -mx-2 -mt-2 mb-1 flex items-center justify-between bg-surface px-5 pb-2 pt-3">
              <span className="text-sm font-semibold text-ink">
                {item.name}: {groupFacet.label.toLowerCase()} &amp; {entryFacet.label.toLowerCase()}
              </span>
              <span className="h-1 w-9 rounded-full bg-ink/15" />
            </div>
          )}
          {groups.map(({ group, entries, groupReason }) => {
            const headingId = `${uid}-group-${group.id}`;
            return (
              <div key={group.id} role="group" aria-labelledby={headingId} className="py-1 first:pt-0.5">
                <div id={headingId} className="px-3 pb-1 pt-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">{group.label}</span>
                  <span className={`ml-2 text-[11px] ${groupReason ? "text-ink/45" : "text-ink-muted/80"}`}>
                    {groupReason ?? group.hint}
                  </span>
                </div>
                {entries.map((c) => {
                  const id = c.option.id;
                  const selected = id === value;
                  const highlighted = id === activeId;
                  const disabled = Boolean(c.reason);
                  return (
                    <div
                      key={id}
                      id={optionDomId(id)}
                      data-value={id}
                      role="option"
                      aria-selected={selected}
                      aria-disabled={disabled || undefined}
                      onPointerMove={() => !disabled && setActiveId(id)}
                      onClick={() => !disabled && choose(id)}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors duration-150 ${
                        disabled
                          ? "cursor-not-allowed text-ink/35"
                          : selected
                            ? "cursor-pointer bg-accent-soft font-semibold text-accent"
                            : highlighted
                              ? "cursor-pointer bg-tile text-ink"
                              : "cursor-pointer text-ink"
                      }`}
                    >
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate">{entryOf(c)?.hint ?? c.option.label}</span>
                        {disabled && !groupReason && (
                          <span className="text-[11px] font-normal text-ink/45">{c.reason}</span>
                        )}
                      </span>
                      {selected && <CheckIcon className="size-3.5 shrink-0" />}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>,
        document.body,
      )}
    </div>
  );
}
