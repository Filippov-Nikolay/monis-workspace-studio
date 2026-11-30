import type { Category, Product } from "@/lib/catalog";
import { availableOptions, type ResolvedWorkspace, type WorkspaceConfig } from "@/lib/workspace-config";
import { OptionChips } from "./OptionChips";
import { ProductCard } from "./ProductCard";

interface ProductPickerProps {
  category: Category;
  items: readonly Product[];
  config: WorkspaceConfig;
  resolved: ResolvedWorkspace;
  onSelectDesk: (id: string) => void;
  onSelectChair: (id: string) => void;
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
        // Only options that fit the current setup (e.g. "Middle" needs three screens).
        const entry = resolved.accessories.find((a) => a.item.id === item.id);
        const options = item.category === "accessory" ? availableOptions(item, resolved.accessories) : [];
        return (
          // Cards ease in one after another when the category changes (keys differ per category).
          <li key={item.id} className="card-in flex" style={{ animationDelay: `${i * 45}ms` }}>
            <ProductCard
              product={item}
              selected={selected}
              mode={category === "accessory" ? "toggle" : "select"}
              layout={layout}
              onActivate={onActivate}
            >
              {item.category === "accessory" && entry && options.length > 1 && (
                <OptionChips
                  item={item}
                  options={options}
                  value={entry.option.id}
                  onChange={(optionId) => onAccessoryOption(item.id, optionId)}
                />
              )}
            </ProductCard>
          </li>
        );
      })}
    </ul>
  );
}
