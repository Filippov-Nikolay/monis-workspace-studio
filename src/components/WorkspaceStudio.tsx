"use client";

import { useCallback, useRef, useState } from "react";
import { CATEGORIES, getAccessory, getChair, getDesk, type Category } from "@/lib/catalog";
import { useWorkspaceConfig } from "@/lib/workspace-config";
import { CategoryTabs, tabId } from "./CategoryTabs";
import { ProductPicker } from "./ProductPicker";
import { SetupSummary } from "./SetupSummary";
import { WorkspacePreview } from "./WorkspacePreview";
import { ArrowRightIcon } from "./icons";

const PANEL_ID = "product-panel";

/** Owns the configuration and wires the builder, the scene and the summary to it. */
export function WorkspaceStudio() {
  const { config, resolved, selectDesk, selectChair, toggleAccessory } = useWorkspaceConfig();
  const [activeCategory, setActiveCategory] = useState<Category>("desk");
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const rentButtonRef = useRef<HTMLButtonElement>(null);

  const onSelectDesk = useCallback(
    (id: string) => {
      selectDesk(id);
      setAnnouncement(`${getDesk(id).name} selected`);
    },
    [selectDesk],
  );
  const onSelectChair = useCallback(
    (id: string) => {
      selectChair(id);
      setAnnouncement(`${getChair(id).name} selected`);
    },
    [selectChair],
  );
  const onToggleAccessory = useCallback(
    (id: string) => {
      const wasAdded = config.accessoryIds.includes(id);
      toggleAccessory(id);
      setAnnouncement(`${getAccessory(id)?.name} ${wasAdded ? "removed" : "added"}`);
    },
    [config.accessoryIds, toggleAccessory],
  );

  const closeSummary = useCallback(() => {
    setSummaryOpen(false);
    rentButtonRef.current?.focus();
  }, []);

  const active = CATEGORIES.find((c) => c.id === activeCategory) ?? CATEGORIES[0];
  const tabs = CATEGORIES.map((c) => ({
    id: c.id,
    label: c.label,
    count: c.id === "accessory" ? config.accessoryIds.length : undefined,
  }));
  const itemCount = 2 + resolved.accessories.length;

  return (
    <>
      <main className="mx-auto grid w-full max-w-[1600px] flex-1 lg:grid-cols-[minmax(0,1.7fr)_minmax(380px,1fr)] lg:gap-6 lg:px-6 lg:pb-6">
        {/* Scene: sticky on phones so every tap below is visible above. */}
        <section
          aria-label="Workspace preview"
          className="sticky top-0 z-20 bg-milk lg:static lg:flex lg:flex-col lg:justify-center"
        >
          <WorkspacePreview
            workspace={resolved}
            className="shadow-[0_1px_0_rgba(40,30,20,0.06)] lg:rounded-[28px] lg:shadow-[0_30px_60px_-30px_rgba(60,40,20,0.35)] lg:ring-1 lg:ring-line"
          />
          <p className="hidden pt-4 text-sm text-ink-muted lg:block">
            <span className="font-semibold text-ink">{resolved.desk.name}</span>
            {" · "}
            {resolved.chair.name}
            {resolved.accessories.map((a) => ` · ${a.name}`).join("")}
          </p>
        </section>

        <section
          aria-labelledby="builder-title"
          className="flex flex-col gap-3 px-4 pt-3 sm:gap-4 sm:pt-4 lg:self-center lg:rounded-[28px] lg:border lg:border-line lg:bg-surface lg:p-6 xl:p-7"
        >
          <div>
            <h2 id="builder-title" className="font-display text-[22px] leading-tight sm:text-2xl lg:text-[32px]">
              Build your workspace
            </h2>
            <p className="mt-1 hidden text-sm text-ink-muted sm:block">
              Pick a desk and a chair, then add what you need on top.
            </p>
          </div>

          <CategoryTabs
            tabs={tabs}
            active={activeCategory}
            onChange={setActiveCategory}
            panelId={PANEL_ID}
          />

          <div id={PANEL_ID} role="tabpanel" aria-labelledby={tabId(active.id)}>
            <p className="mb-2 text-xs font-medium text-ink-muted sm:mb-2.5">
              {active.id === "accessory" ? "Add as many as you like" : "Choose one"}
            </p>
            <ProductPicker
              category={active.id}
              items={active.items}
              config={config}
              onSelectDesk={onSelectDesk}
              onSelectChair={onSelectChair}
              onToggleAccessory={onToggleAccessory}
            />
          </div>

          <div className="sticky bottom-0 -mx-4 mt-auto border-t border-line bg-milk/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0 lg:pt-2 lg:backdrop-blur-none">
            <button
              ref={rentButtonRef}
              type="button"
              onClick={() => setSummaryOpen(true)}
              aria-haspopup="dialog"
              className="flex h-12 w-full sm:h-13 touch-manipulation items-center justify-center gap-2 rounded-full bg-green px-6 text-base font-semibold text-white shadow-[0_10px_24px_-12px_rgba(31,77,58,0.8)] transition-colors hover:bg-green-strong active:bg-green-strong"
            >
              Rent your setup
              <ArrowRightIcon className="size-4" />
            </button>
            <p className="mt-2 hidden text-center text-xs text-ink-muted sm:block">
              {itemCount} items · review before you rent
            </p>
          </div>
        </section>
      </main>

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <SetupSummary open={summaryOpen} workspace={resolved} onEdit={closeSummary} />
    </>
  );
}
