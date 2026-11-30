"use client";

import { useCallback, useRef, useState, type CSSProperties } from "react";
import { CATEGORIES, getAccessory, getChair, getDesk, type Category } from "@/lib/catalog";
import { useWorkspaceConfig } from "@/lib/workspace-config";
import { CategoryTabs, tabId } from "./CategoryTabs";
import { ProductPicker } from "./ProductPicker";
import { SetupSummary } from "./SetupSummary";
import { WorkspacePreview } from "./WorkspacePreview";
import { ArrowRightIcon } from "./icons";

const PANEL_ID = "product-panel";

const CATEGORY_HINT: Record<Category, string> = {
  desk: "Choose one desk",
  chair: "Choose one chair",
  accessory: "Add as many as you like",
};

/** Owns the configuration and wires the builder, the scene and the summary to it. */
export function WorkspaceStudio() {
  const { config, resolved, selectDesk, selectChair, toggleAccessory } = useWorkspaceConfig();
  const [activeCategory, setActiveCategory] = useState<Category>("desk");
  const [direction, setDirection] = useState(1);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const rentButtonRef = useRef<HTMLButtonElement>(null);

  const changeCategory = useCallback(
    (next: Category) => {
      const from = CATEGORIES.findIndex((c) => c.id === activeCategory);
      const to = CATEGORIES.findIndex((c) => c.id === next);
      if (from !== to) setDirection(to > from ? 1 : -1);
      setActiveCategory(next);
    },
    [activeCategory],
  );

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
      <main className="mx-auto grid w-full max-w-[1680px] flex-1 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_minmax(400px,440px)] lg:gap-5 lg:px-5 lg:pb-5 xl:grid-cols-[minmax(0,1fr)_460px]">
        {/* Scene: sticky on phones so every tap below stays visible above. */}
        <section aria-label="Workspace preview" className="sticky top-0 z-20 lg:static lg:min-h-0">
          <WorkspacePreview
            workspace={resolved}
            className="h-[40svh] min-h-[230px] max-h-[440px] w-full shadow-[0_1px_0_rgba(40,30,20,0.08)] lg:h-full lg:max-h-none lg:rounded-[28px] lg:shadow-[0_1px_2px_rgba(40,30,20,0.06),0_24px_48px_-28px_rgba(60,40,20,0.35)]"
          >
            <div className="pointer-events-none absolute inset-x-5 bottom-5 z-[70] hidden items-end justify-between gap-4 lg:flex">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl bg-surface/80 px-4 py-2.5 text-sm text-ink-muted shadow-[0_8px_24px_-12px_rgba(40,30,20,0.35)] backdrop-blur-md">
                <span className="font-semibold text-ink">{resolved.desk.name}</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-ink">{resolved.chair.name}</span>
                {resolved.accessories.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {resolved.accessories.length} accessor
                      {resolved.accessories.length === 1 ? "y" : "ies"}
                    </span>
                  </>
                )}
              </p>
            </div>
          </WorkspacePreview>
        </section>

        <section
          aria-labelledby="builder-title"
          className="flex flex-col gap-3 px-4 pt-4 lg:min-h-0 lg:gap-5 lg:rounded-[28px] lg:bg-surface lg:p-6 lg:shadow-[0_1px_2px_rgba(40,30,20,0.06),0_24px_48px_-28px_rgba(60,40,20,0.25)] xl:p-7"
        >
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="builder-title" className="font-display text-[22px] leading-tight lg:text-[34px]">
              Build your workspace
            </h2>
            <p className="shrink-0 text-xs text-ink-muted lg:hidden">{itemCount} items</p>
          </div>
          <p className="-mt-3 hidden text-[15px] leading-relaxed text-ink-muted lg:block">
            Choose a desk and a chair, then add what you need on top. The room updates as you go.
          </p>

          <CategoryTabs tabs={tabs} active={activeCategory} onChange={changeCategory} panelId={PANEL_ID} />

          <div
            id={PANEL_ID}
            role="tabpanel"
            aria-labelledby={tabId(active.id)}
            className="lg:-mx-1 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:px-1 lg:pb-1"
            style={{ "--dir": direction } as CSSProperties}
          >
            <p key={`hint-${active.id}`} className="card-in mb-2 text-xs font-medium text-ink-muted lg:mb-3 lg:text-[13px]">
              {CATEGORY_HINT[active.id]}
            </p>
            <ProductPicker
              key={active.id}
              category={active.id}
              items={active.items}
              config={config}
              onSelectDesk={onSelectDesk}
              onSelectChair={onSelectChair}
              onToggleAccessory={onToggleAccessory}
            />
          </div>

          <div className="sticky bottom-0 -mx-4 mt-auto border-t border-line bg-milk/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:static lg:mx-0 lg:border-line lg:bg-transparent lg:px-0 lg:pb-0 lg:pt-5 lg:backdrop-blur-none">
            <div className="mb-3 hidden items-baseline justify-between text-sm lg:flex">
              <span className="text-ink-muted">Your setup</span>
              <span className="font-semibold text-ink">{itemCount} items</span>
            </div>
            <button
              ref={rentButtonRef}
              type="button"
              onClick={() => setSummaryOpen(true)}
              aria-haspopup="dialog"
              className="group flex h-12 w-full touch-manipulation items-center justify-center gap-2 rounded-full bg-green px-6 text-base font-semibold text-white shadow-[0_10px_24px_-12px_rgba(31,77,58,0.8)] transition-colors hover:bg-green-strong active:bg-green-strong lg:h-14"
            >
              Rent your setup
              <ArrowRightIcon className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>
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
