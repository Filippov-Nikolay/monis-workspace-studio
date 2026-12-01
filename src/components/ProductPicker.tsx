"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Category, Product } from "@/lib/catalog";
import { previewChoices, type ResolvedWorkspace, type WorkspaceConfig } from "@/lib/workspace-config";
import { DeskSizePicker, deskLengthsLabel } from "./DeskSizePicker";
import { FacetChips } from "./FacetChips";
import { OptionChips } from "./OptionChips";
import { OptionSelect } from "./OptionSelect";
import { ProductCard } from "./ProductCard";

interface ProductPickerProps {
  category: Category;
  items: readonly Product[];
  config: WorkspaceConfig;
  resolved: ResolvedWorkspace;
  onSelectDesk: (id: string | null) => void;
  onSelectChair: (id: string | null) => void;
  onToggleAccessory: (id: string) => void;
  onAccessoryOption: (id: string, optionId: string) => void;
  onDeskSize: (size: string) => void;
}

const sectionId = (category: Category, group: string) =>
  `section-${category}-${group.toLowerCase().replace(/\W+/g, "-")}`;

/**
 * Cards for the active category, built straight from the catalog. Long
 * categories are split into sections (catalog `group`), with a jump bar and
 * headers that stay pinned while the panel scrolls.
 */
export function ProductPicker({
  category,
  items,
  config,
  resolved,
  onSelectDesk,
  onSelectChair,
  onToggleAccessory,
  onAccessoryOption,
  onDeskSize,
}: ProductPickerProps) {
  const isSelected = (id: string) =>
    category === "desk"
      ? config.deskId === id
      : category === "chair"
        ? config.chairId === id
        : config.accessoryIds.includes(id);

  const onActivate =
    category === "desk" ? onSelectDesk : category === "chair" ? onSelectChair : onToggleAccessory;

  // Up to three options fit side by side on a phone; longer lists become compact rows.
  const layout = items.length > 3 ? "row" : "tile";
  const dense = items.length > 3;

  const renderCard = (item: Product, i: number) => {
    const selected = isSelected(item.id);
    let extra: ReactNode = null;
    let unavailable: string | null = null;
    let meta: string | undefined;

    if (item.category === "desk") {
      meta = deskLengthsLabel(item.id);
      // Desktop: pick the length right in the selected desk's card (phones get it under the list).
      if (selected)
        extra = (
          <DeskSizePicker
            variant="card"
            className="hidden lg:flex"
            deskId={item.id}
            value={config.deskSize}
            onChange={onDeskSize}
          />
        );
    }

    if (item.category === "accessory") {
      // Judged on the setup you'd get by adding it (with anything it brings along).
      const choices = previewChoices(config, item.id);
      const fitting = choices.filter((c) => !c.reason);
      const entry = resolved.accessories.find((a) => a.item.id === item.id);
      if (fitting.length === 0 && choices.length > 0) {
        const reasons = [...new Set(choices.map((c) => c.reason))];
        unavailable = `Doesn't fit this setup: ${reasons.join("; ")}.`;
      } else if (entry && choices.length > 1) {
        extra = item.facets && item.facetPicker === "chips" ? (
          <FacetChips
            item={item}
            choices={choices}
            value={entry.option.id}
            onChange={(optionId) => onAccessoryOption(item.id, optionId)}
          />
        ) : item.facets ? (
          <OptionSelect
            item={item}
            choices={choices}
            value={entry.option.id}
            onChange={(optionId) => onAccessoryOption(item.id, optionId)}
          />
        ) : (
          <OptionChips
            item={item}
            choices={choices}
            value={entry.option.id}
            onChange={(optionId) => onAccessoryOption(item.id, optionId)}
          />
        );
      }
    }

    return (
      // Cards ease in one after another when the category changes (keys differ per category).
      <li key={item.id} className="card-in flex" style={{ animationDelay: `${i * 40}ms` }}>
        <ProductCard
          product={item}
          selected={selected}
          mode={category === "accessory" ? "toggle" : "select"}
          layout={layout}
          dense={dense}
          unavailable={unavailable}
          meta={meta}
          onActivate={onActivate}
        >
          {extra}
        </ProductCard>
      </li>
    );
  };

  const listClass = `grid gap-2 sm:gap-3 lg:grid-cols-1 lg:gap-3 ${layout === "tile" ? "grid-cols-3" : "grid-cols-1"}`;

  // Sections, in catalog order of first appearance.
  const groups = [...new Set(items.map((i) => i.group).filter((g): g is string => Boolean(g)))];
  if (groups.length < 2)
    return (
      <>
        <ul className={listClass}>{items.map(renderCard)}</ul>
        {category === "desk" && config.deskId && (
          <DeskSizePicker className="lg:hidden" deskId={config.deskId} value={config.deskSize} onChange={onDeskSize} />
        )}
      </>
    );

  return (
    <Sections
      category={category}
      groups={groups}
      render={(group, start) =>
        items.filter((i) => i.group === group).map((item, k) => renderCard(item, start + k))
      }
      countOf={(group) => items.filter((i) => i.group === group).length}
      addedOf={(group) => items.filter((i) => i.group === group && isSelected(i.id)).length}
      listClass={listClass}
    />
  );
}

/**
 * Sectioned list with one sticky jump bar on top. The bar highlights the
 * section you are in (scroll spy) and scrolls to a section on click.
 */
function Sections({
  category,
  groups,
  render,
  countOf,
  addedOf,
  listClass,
}: {
  category: Category;
  groups: string[];
  render: (group: string, startIndex: number) => ReactNode;
  countOf: (group: string) => number;
  addedOf: (group: string) => number;
  listClass: string;
}) {
  const navRef = useRef<HTMLElement>(null);
  const [current, setCurrent] = useState(groups[0]);
  // Section just jumped to: its title flashes so you see where you landed.
  const [flash, setFlash] = useState<string | null>(null);
  // While a jump is scrolling, the scroll spy must not overrule the clicked chip
  // (a section near the end can't reach the top, so the spy would pick another).
  const lockUntil = useRef(0);
  const groupsKey = groups.join("|");

  useEffect(() => {
    const groups = groupsKey.split("|");
    const nav = navRef.current;
    if (!nav) return;
    // Scrolls either inside the desktop panel or with the page on phones.
    const scroller = nav.closest<HTMLElement>("#product-panel");
    const update = () => {
      if (performance.now() < lockUntil.current) return;
      const line = nav.getBoundingClientRect().bottom + 8;
      let active = groups[0];
      for (const g of groups) {
        const el = document.getElementById(sectionId(category, g));
        if (el && el.getBoundingClientRect().top <= line) active = g;
      }
      // At the very bottom the last section is the one in view.
      if (scroller && scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 4 && scroller.scrollTop > 0)
        active = groups[groups.length - 1];
      setCurrent(active);
    };
    update();
    scroller?.addEventListener("scroll", update, { passive: true });
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      scroller?.removeEventListener("scroll", update);
      window.removeEventListener("scroll", update);
    };
  }, [category, groupsKey]);

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 1400);
    return () => clearTimeout(t);
  }, [flash]);

  /**
   * Scroll so the section title sits just below whatever covers the top: the
   * sticky jump bar inside the desktop panel, or the sticky scene on phones.
   */
  const jumpTo = (group: string, clickedAt: number) => {
    const nav = navRef.current;
    const section = document.getElementById(sectionId(category, group));
    if (!nav || !section) return;
    const behavior: ScrollBehavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    const scroller = nav.closest<HTMLElement>("#product-panel");
    const panelScrolls = scroller && getComputedStyle(scroller).overflowY !== "visible";
    // Event timestamps share performance.now()'s clock.
    lockUntil.current = clickedAt + 900;
    setCurrent(group);
    setFlash(group);
    if (scroller && panelScrolls) {
      const gap = nav.getBoundingClientRect().bottom - scroller.getBoundingClientRect().top + 10;
      const top = section.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - gap;
      scroller.scrollTo({ top, behavior });
    } else {
      const stage = document.querySelector('[data-variant="stage"]')?.getBoundingClientRect();
      const covered = stage && stage.top <= 1 ? stage.bottom : 0;
      window.scrollTo({ top: section.getBoundingClientRect().top + window.scrollY - covered - 12, behavior });
    }
  };

  // Fade the bar's right edge only when the chips actually run past it.
  const [overflowing, setOverflowing] = useState(false);
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const check = () => setOverflowing(nav.scrollWidth > nav.clientWidth + 1);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(nav);
    return () => ro.disconnect();
  }, [groupsKey]);

  // Index of each section's first card (for the staggered entrance).
  const starts = groups.map((_, i) => groups.slice(0, i).reduce((n, g) => n + countOf(g), 0));
  return (
    <div className="flex flex-col gap-6">
      <nav
        ref={navRef}
        aria-label="Jump to section"
        data-overflowing={overflowing || undefined}
        // Vertical padding leaves room for the chips' focus ring (the bar clips overflow).
        className="jump-bar card-in -mt-1 flex gap-1.5 overflow-x-auto py-1 lg:sticky lg:-top-1 lg:z-10 lg:-mx-3 lg:-mt-2 lg:border-b lg:border-line/70 lg:bg-surface lg:px-3 lg:pb-2 lg:pt-1.5"
      >
        {groups.map((group) => {
          const added = addedOf(group);
          const isCurrent = group === current;
          return (
            <button
              key={group}
              type="button"
              aria-controls={sectionId(category, group)}
              aria-current={isCurrent ? "true" : undefined}
              onClick={(e) => jumpTo(group, e.timeStamp)}
              // A slim ring hugging the pill, keyboard only (buttons don't show it on mouse clicks).
              className={`inline-flex h-8 shrink-0 touch-manipulation items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-1 ${
                isCurrent ? "bg-ink text-white" : "bg-tile text-ink-muted hover:bg-accent-soft hover:text-accent"
              }`}
            >
              {group}
              {added > 0 && (
                <span
                  aria-label={`${added} added`}
                  className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 text-[10px] leading-none text-white"
                >
                  {added}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {groups.map((group, i) => {
        const headingId = `${sectionId(category, group)}-title`;
        const n = countOf(group);
        return (
          <section key={group} id={sectionId(category, group)} aria-labelledby={headingId}>
            <h3
              id={headingId}
              className={`-ml-2 mb-2 flex w-fit items-baseline gap-2 rounded-lg px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors duration-500 ${
                flash === group ? "bg-accent-soft text-accent" : "text-ink-muted"
              }`}
            >
              {group}
              <span className="font-medium normal-case tracking-normal text-ink-muted/70">
                {n} {n === 1 ? "item" : "items"}
              </span>
            </h3>
            <ul className={listClass}>{render(group, starts[i])}</ul>
          </section>
        );
      })}
    </div>
  );
}
