"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Category, Product } from "@/lib/catalog";
import { previewChoices, type ResolvedWorkspace, type WorkspaceConfig } from "@/lib/workspace-config";
import { DeskSizePicker, deskLengthsLabel } from "./DeskSizePicker";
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
        extra = item.facets ? (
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

  const listClass = `grid gap-2 sm:gap-3 lg:grid-cols-1 lg:gap-2 ${layout === "tile" ? "grid-cols-3" : "grid-cols-1"}`;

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
  const groupsKey = groups.join("|");

  useEffect(() => {
    const groups = groupsKey.split("|");
    const nav = navRef.current;
    if (!nav) return;
    // Scrolls either inside the desktop panel or with the page on phones.
    const scroller = nav.closest<HTMLElement>("#product-panel");
    const update = () => {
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

  // Index of each section's first card (for the staggered entrance).
  const starts = groups.map((_, i) => groups.slice(0, i).reduce((n, g) => n + countOf(g), 0));
  return (
    <div className="flex flex-col gap-4">
      <nav
        ref={navRef}
        aria-label="Jump to section"
        className="card-in -mt-1 flex flex-wrap gap-1.5 lg:sticky lg:-top-1 lg:z-10 lg:-mx-3 lg:-mt-2 lg:border-b lg:border-line/70 lg:bg-surface lg:px-3 lg:pb-2.5 lg:pt-2"
      >
        {groups.map((group) => {
          const added = addedOf(group);
          const isCurrent = group === current;
          return (
            <a
              key={group}
              href={`#${sectionId(category, group)}`}
              aria-current={isCurrent ? "true" : undefined}
              onClick={(e) => {
                e.preventDefault();
                setCurrent(group);
                document
                  .getElementById(sectionId(category, group))
                  ?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className={`inline-flex h-8 touch-manipulation items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors duration-200 ${
                isCurrent ? "bg-ink text-white" : "bg-tile text-ink-muted hover:bg-green-soft hover:text-green"
              }`}
            >
              {group}
              {added > 0 && (
                <span
                  aria-label={`${added} added`}
                  className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-green px-1 text-[10px] leading-none text-white"
                >
                  {added}
                </span>
              )}
            </a>
          );
        })}
      </nav>

      {groups.map((group, i) => {
        const headingId = `${sectionId(category, group)}-title`;
        const n = countOf(group);
        return (
          // scroll-margin keeps the section title clear of the sticky jump bar.
          <section key={group} id={sectionId(category, group)} aria-labelledby={headingId} className="scroll-mt-14">
            <h3
              id={headingId}
              className="mb-2 flex items-baseline gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted"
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
