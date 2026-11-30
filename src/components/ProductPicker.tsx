import type { Category, Product } from "@/lib/catalog";
import type { WorkspaceConfig } from "@/lib/workspace-config";
import { ProductCard } from "./ProductCard";

interface ProductPickerProps {
  category: Category;
  items: readonly Product[];
  config: WorkspaceConfig;
  onSelectDesk: (id: string) => void;
  onSelectChair: (id: string) => void;
  onToggleAccessory: (id: string) => void;
}

/** Cards for the active category, built straight from the catalog. */
export function ProductPicker({
  category,
  items,
  config,
  onSelectDesk,
  onSelectChair,
  onToggleAccessory,
}: ProductPickerProps) {
  const isSelected = (id: string) =>
    category === "desk"
      ? config.deskId === id
      : category === "chair"
        ? config.chairId === id
        : config.accessoryIds.includes(id);

  const onActivate =
    category === "desk" ? onSelectDesk : category === "chair" ? onSelectChair : onToggleAccessory;

  return (
    <ul className="grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-2 xl:grid-cols-3">
      {items.map((item) => (
        <li key={item.id} className="flex">
          <ProductCard
            product={item}
            selected={isSelected(item.id)}
            mode={category === "accessory" ? "toggle" : "select"}
            onActivate={onActivate}
          />
        </li>
      ))}
    </ul>
  );
}
