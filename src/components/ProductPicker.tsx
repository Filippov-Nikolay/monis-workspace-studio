import type { Category, Product } from "@/lib/catalog";
import { previewChoices, type ResolvedWorkspace, type WorkspaceConfig } from "@/lib/workspace-config";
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
}

/** Cards for the active category, built straight from the catalog. */
export function ProductPicker({
  category,
  items,
  config,
  resolved,
  onSelectDesk,
  onSelectChair,
  onToggleAccessory,
  onAccessoryOption,
}: ProductPickerProps) {
  const isSelected = (id: string) =>
    category === "desk"
      ? config.deskId === id
      : category === "chair"
        ? config.chairId === id
        : config.accessoryIds.includes(id);

  const onActivate =
    category === "desk" ? onSelectDesk : category === "chair" ? onSelectChair : onToggleAccessory;

  // Up to three options fit side by side on a phone; longer lists become rows.
  const layout = items.length > 3 ? "row" : "tile";

  return (
    <ul
      className={`grid gap-2 sm:gap-3 lg:grid-cols-1 lg:gap-2.5 ${layout === "tile" ? "grid-cols-3" : "grid-cols-1"}`}
    >
      {items.map((item, i) => {
        const selected = isSelected(item.id);
        let extra = null;
        let unavailable: string | null = null;

        if (item.category === "accessory") {
          // Judged on the setup you'd get by adding it (with anything it brings along).
          const choices = previewChoices(config, item.id);
          const fitting = choices.filter((c) => !c.reason);
          const entry = resolved.accessories.find((a) => a.item.id === item.id);
          if (fitting.length === 0 && choices.length > 0) {
            // Nothing fits this desk / screen count: explain instead of offering a dead button.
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
          <li key={item.id} className="card-in flex" style={{ animationDelay: `${i * 45}ms` }}>
            <ProductCard
              product={item}
              selected={selected}
              mode={category === "accessory" ? "toggle" : "select"}
              layout={layout}
              unavailable={unavailable}
              onActivate={onActivate}
            >
              {extra}
            </ProductCard>
          </li>
        );
      })}
    </ul>
  );
}
