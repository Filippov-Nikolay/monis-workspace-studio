"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { CATEGORIES, getAccessory, getChair, getDesk, getOption, type Category } from "@/lib/catalog";
import { loadSetup, saveSetup } from "@/lib/saved-setup";
import { DEFAULT_CONFIG, useWorkspaceConfig } from "@/lib/workspace-config";
import { CategoryTabs, tabId } from "./CategoryTabs";
import { ProductPicker } from "./ProductPicker";
import { SetupSummary } from "./SetupSummary";
import { WorkspacePreview } from "./WorkspacePreview";
import { StudioPreloader } from "./StudioPreloader";
import { ArrowRightIcon, CheckIcon, MoonIcon, SunIcon } from "./icons";

const PANEL_ID = "product-panel";

const CATEGORY_HINT: Record<Category, string> = {
  desk: "Choose one desk",
  chair: "Choose one chair",
  accessory: "Add as many as you like",
};

/** Owns the configuration and wires the builder, the scene and the summary to it. */
export function WorkspaceStudio() {
  const {
    config,
    resolved,
    selectDesk,
    selectChair,
    setDeskSize,
    clearAccessories,
    toggleAccessory,
    setAccessoryOption,
    replaceConfig,
  } = useWorkspaceConfig();
  const [activeCategory, setActiveCategory] = useState<Category>("desk");
  const [restored, setRestored] = useState(false);
  // Bumped when a setup is loaded wholesale, so the room re-mounts instead of animating a swap.
  const [sceneKey, setSceneKey] = useState(0);
  const [direction, setDirection] = useState(1);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [night, setNight] = useState(false);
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
    (id: string | null) => {
      selectDesk(id);
      setAnnouncement(id ? `${getDesk(id).name} selected` : "No desk");
    },
    [selectDesk],
  );
  const onSelectChair = useCallback(
    (id: string | null) => {
      selectChair(id);
      setAnnouncement(id ? `${getChair(id).name} selected` : "No chair");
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
  const onDeskSize = useCallback(
    (size: string) => {
      setDeskSize(size);
      setAnnouncement(`Desk size ${size.toUpperCase()}`);
    },
    [setDeskSize],
  );
  const onAccessoryOption = useCallback(
    (id: string, optionId: string) => {
      setAccessoryOption(id, optionId);
      const item = getAccessory(id);
      if (item) setAnnouncement(`${getOption(item, optionId).label} selected for ${item.name}`);
    },
    [setAccessoryOption],
  );

  // Restore the last setup before the first paint (the <head> guard keeps the
  // builder hidden until then, so the default setup never flashes)…
  // Syncing once from an external store (localStorage) is what effects are for;
  // it must be a layout effect so the restored setup is what first paints.
  /* eslint-disable react-hooks/set-state-in-effect */
  useLayoutEffect(() => {
    const saved = loadSetup();
    if (saved) {
      replaceConfig(saved.config);
      setActiveCategory(saved.category);
      setNight(saved.night);
      setSceneKey((k) => k + 1);
    }
    setRestored(true);
    delete document.documentElement.dataset.restoring;
  }, [replaceConfig]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // …and remember every change afterwards.
  useEffect(() => {
    if (restored) saveSetup({ config, category: activeCategory, night });
  }, [restored, config, activeCategory, night]);

  const isDefault =
    config.deskId === DEFAULT_CONFIG.deskId &&
    config.chairId === DEFAULT_CONFIG.chairId &&
    config.deskSize === DEFAULT_CONFIG.deskSize &&
    config.accessoryIds.length === 0;
  const startOver = useCallback(() => {
    replaceConfig(DEFAULT_CONFIG);
    setActiveCategory("desk");
    setAnnouncement("Setup reset to the default desk and chair");
  }, [replaceConfig]);

  const closeSummary = useCallback(() => {
    setSummaryOpen(false);
    rentButtonRef.current?.focus();
  }, []);

  const active = CATEGORIES.find((c) => c.id === activeCategory) ?? CATEGORIES[0];
  const tabs = CATEGORIES.map((c) => ({
    id: c.id,
    label: c.label,
    count: c.id === "accessory" ? resolved.accessories.length : undefined,
  }));
  const itemCount = (resolved.desk ? 1 : 0) + (resolved.chair ? 1 : 0) + resolved.accessories.length;
  const itemsLabel = itemCount === 1 ? "1 item" : `${itemCount} items`;

  // "None" for each category: no desk, no chair, no accessories.
  const none = {
    desk: { label: "No desk", on: config.deskId === null, pick: () => onSelectDesk(null) },
    chair: { label: "No chair", on: config.chairId === null, pick: () => onSelectChair(null) },
    accessory: {
      label: "None",
      on: config.accessoryIds.length === 0,
      pick: () => {
        clearAccessories();
        setAnnouncement("All accessories removed");
      },
    },
  }[active.id];

  return (
    <>
      <StudioPreloader ready={restored} />
      <main className="mx-auto grid w-full grid-cols-[minmax(0,1fr)] overflow-x-clip max-w-[1680px] flex-1 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_minmax(420px,460px)] lg:gap-5 lg:px-5 lg:pb-5 xl:grid-cols-[minmax(0,1fr)_520px]">
        {/* Scene: sticky on phones so every tap below stays visible above. */}
        <section aria-label="Workspace preview" className="sticky top-0 z-20 lg:static lg:min-h-0">
          <WorkspacePreview
            key={sceneKey}
            workspace={resolved}
            night={night}
            className="h-[40svh] min-h-[230px] max-h-[440px] w-full shadow-[0_1px_0_rgba(38,38,36,0.08)] lg:h-full lg:max-h-none lg:rounded-[28px] lg:shadow-[0_1px_2px_rgba(38,38,36,0.06),0_24px_48px_-28px_rgba(38,38,36,0.35)]"
          >
            {/* Day / night: shows what the lamp, screens and light bar do after dark. */}
            <button
              type="button"
              aria-pressed={night}
              aria-label="Night view"
              onClick={() => {
                setNight((n) => !n);
                setAnnouncement(night ? "Day view" : "Night view");
              }}
              className="group absolute right-3 top-3 z-[70] flex h-9 touch-manipulation items-center gap-1 rounded-full bg-surface/85 p-1 text-xs font-semibold shadow-[0_8px_24px_-12px_rgba(20,20,40,0.45)] ring-1 ring-black/5 backdrop-blur-md lg:right-5 lg:top-5 lg:h-10"
            >
              <span
                className={`flex h-full items-center gap-1.5 rounded-full px-2.5 transition-colors duration-300 ${
                  night ? "text-ink-muted group-hover:text-ink" : "bg-white text-ink shadow-sm"
                }`}
              >
                <SunIcon className="size-4" />
                <span className="hidden sm:inline">Day</span>
              </span>
              <span
                className={`flex h-full items-center gap-1.5 rounded-full px-2.5 transition-colors duration-300 ${
                  night ? "bg-[#1F2A44] text-white shadow-sm" : "text-ink-muted group-hover:text-ink"
                }`}
              >
                <MoonIcon className="size-4" />
                <span className="hidden sm:inline">Night</span>
              </span>
            </button>
            <div className="pointer-events-none absolute inset-x-5 bottom-5 z-[70] hidden items-end justify-between gap-4 lg:flex">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl bg-surface/80 px-4 py-2.5 text-sm text-ink-muted shadow-[0_8px_24px_-12px_rgba(38,38,36,0.35)] backdrop-blur-md">
                {[resolved.desk?.name, resolved.chair?.name]
                  .filter(Boolean)
                  .map((name, i) => (
                    <span key={name} className="flex items-center gap-2">
                      {i > 0 && <span aria-hidden="true">·</span>}
                      <span className="font-semibold text-ink">{name}</span>
                    </span>
                  ))}
                {itemCount === 0 && <span>Empty room — pick something</span>}
                {resolved.accessories.length > 0 && (
                  <>
                    {(resolved.desk || resolved.chair) && <span aria-hidden="true">·</span>}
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
          className="flex flex-col gap-3 px-4 pt-4 lg:min-h-0 lg:gap-5 lg:rounded-[28px] lg:bg-surface lg:p-6 lg:shadow-[0_1px_2px_rgba(38,38,36,0.06),0_24px_48px_-28px_rgba(38,38,36,0.25)] xl:p-7"
        >
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="builder-title" className="panel-title min-w-0 font-display text-[22px] leading-tight lg:text-[34px]">
              Build your workspace
            </h2>
            <p className="flex shrink-0 items-baseline gap-3 text-xs text-ink-muted">
              <span className="lg:hidden">{itemsLabel}</span>
              {!isDefault && (
                <button
                  type="button"
                  onClick={startOver}
                  className="touch-manipulation rounded-full px-1 font-semibold text-ink-muted underline decoration-ink/25 underline-offset-4 transition-colors hover:text-accent hover:decoration-accent lg:text-[13px]"
                >
                  Start over
                </button>
              )}
            </p>
          </div>
          <p className="panel-intro -mt-3 hidden text-[15px] leading-relaxed text-ink-muted lg:block">
            Choose a desk and a chair, then add what you need on top. The room updates as you go.
          </p>

          <CategoryTabs tabs={tabs} active={activeCategory} onChange={changeCategory} panelId={PANEL_ID} />

          <div
            id={PANEL_ID}
            role="tabpanel"
            aria-labelledby={tabId(active.id)}
            className="panel-scroll lg:-mx-3 lg:-mt-1 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overflow-x-hidden lg:px-3 lg:pb-6 lg:pt-1"
            style={{ "--dir": direction } as CSSProperties}
          >
            <div key={`hint-${active.id}`} className="card-in mb-2 flex items-center justify-between gap-3 lg:mb-3">
              <p className="text-xs font-medium text-ink-muted lg:text-[13px]">{CATEGORY_HINT[active.id]}</p>
              <button
                type="button"
                aria-pressed={none.on}
                onClick={none.pick}
                className={`inline-flex h-8 shrink-0 touch-manipulation items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors duration-200 ${
                  none.on
                    ? "border-accent bg-accent text-white"
                    : "border-line bg-surface text-ink-muted hover:border-accent hover:bg-accent-soft hover:text-accent"
                }`}
              >
                {none.on && <CheckIcon className="size-3" />}
                {none.label}
              </button>
            </div>
            <ProductPicker
              key={active.id}
              category={active.id}
              items={active.items}
              config={config}
              resolved={resolved}
              onSelectDesk={onSelectDesk}
              onSelectChair={onSelectChair}
              onToggleAccessory={onToggleAccessory}
              onAccessoryOption={onAccessoryOption}
              onDeskSize={onDeskSize}
            />
          </div>

          <div className="sticky bottom-0 -mx-4 mt-auto border-t border-line bg-canvas/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:static lg:mx-0 lg:border-line/70 lg:bg-transparent lg:px-0 lg:pb-0 lg:pt-4 lg:backdrop-blur-none">
            <button
              ref={rentButtonRef}
              type="button"
              onClick={() => itemCount > 0 && setSummaryOpen(true)}
              aria-disabled={itemCount === 0 || undefined}
              aria-describedby={itemCount === 0 ? "empty-setup-hint" : undefined}
              aria-haspopup="dialog"
              className="group flex h-12 w-full touch-manipulation items-center justify-center gap-2 rounded-full bg-accent px-6 text-base font-semibold text-white shadow-[0_10px_24px_-12px_rgba(86,107,54,0.8)] transition-[background-color,box-shadow] duration-200 hover:bg-accent-strong hover:shadow-[0_18px_34px_-12px_rgba(86,107,54,0.95)] active:bg-accent-strong aria-disabled:cursor-not-allowed aria-disabled:bg-ink/25 aria-disabled:shadow-none lg:h-14"
            >
              Rent your setup
              <ArrowRightIcon className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
              {itemCount > 0 && (
                <span className="ml-1 hidden rounded-full bg-white/15 px-2.5 py-0.5 text-[13px] font-medium lg:inline">
                  {itemsLabel}
                </span>
              )}
            </button>
            {itemCount === 0 && (
              <p id="empty-setup-hint" className="mt-2 text-center text-xs text-ink-muted">
                Add at least one item to rent a setup.
              </p>
            )}
          </div>
        </section>
      </main>

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <SetupSummary open={summaryOpen} workspace={resolved} night={night} onEdit={closeSummary} />
    </>
  );
}
