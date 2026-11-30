import { useCallback, useMemo, useReducer } from "react";
import {
  ACCESSORIES,
  CHAIRS,
  DESKS,
  getAccessory,
  getChair,
  getDesk,
  getOption,
  type Accessory,
  type AccessoryLayer,
  type AccessoryOption,
  type Chair,
  type Desk,
} from "./catalog";

/** The single source of truth for what the user has built. */
export interface WorkspaceConfig {
  deskId: string;
  chairId: string;
  /** Added accessories, kept in catalog order so every view lists them the same way. */
  accessoryIds: readonly string[];
  /**
   * Chosen option per accessory (screens, placement). Kept even after the item
   * is removed, so adding it back restores the last choice.
   */
  accessoryOptions: Readonly<Record<string, string>>;
}

export const DEFAULT_CONFIG: WorkspaceConfig = {
  deskId: DESKS[0].id,
  chairId: CHAIRS[0].id,
  accessoryIds: [],
  accessoryOptions: {},
};

type Action =
  | { type: "selectDesk"; id: string }
  | { type: "selectChair"; id: string }
  | { type: "toggleAccessory"; id: string }
  | { type: "setAccessoryOption"; id: string; optionId: string }
  | { type: "replace"; config: WorkspaceConfig };

/**
 * Adds or removes an accessory, keeping dependencies consistent: adding a light
 * bar brings the monitors it clips onto, removing the monitors takes it away.
 */
function withAccessory(ids: readonly string[], id: string, present: boolean): string[] {
  const next = new Set(ids);
  if (present) {
    next.add(id);
    const required = getAccessory(id)?.requires;
    if (required) next.add(required);
  } else {
    next.delete(id);
    ACCESSORIES.filter((a) => a.requires === id).forEach((a) => next.delete(a.id));
  }
  return ACCESSORIES.map((a) => a.id).filter((x) => next.has(x));
}

function reducer(state: WorkspaceConfig, action: Action): WorkspaceConfig {
  switch (action.type) {
    case "selectDesk":
      return state.deskId === action.id ? state : { ...state, deskId: action.id };
    case "selectChair":
      return state.chairId === action.id ? state : { ...state, chairId: action.id };
    case "toggleAccessory":
      return {
        ...state,
        accessoryIds: withAccessory(state.accessoryIds, action.id, !state.accessoryIds.includes(action.id)),
      };
    case "setAccessoryOption":
      // Picking an option means you want the item, so it is added too.
      return {
        ...state,
        accessoryIds: withAccessory(state.accessoryIds, action.id, true),
        accessoryOptions: { ...state.accessoryOptions, [action.id]: action.optionId },
      };
    case "replace":
      return action.config;
  }
}

/** Configuration resolved to catalog items — what every view actually renders. */
export interface ResolvedAccessory {
  item: Accessory;
  option: AccessoryOption;
  /** Layers actually shown (mounted ones only where their target exists). */
  layers: AccessoryLayer[];
  /** Exact name for the summary, e.g. "Monitor Light Bar × 3". */
  name: string;
}

export interface ResolvedWorkspace {
  desk: Desk;
  chair: Chair;
  accessories: ResolvedAccessory[];
}

/** Layers of an option that can be shown, given the accessories resolved so far. */
function visibleLayers(option: AccessoryOption, resolved: readonly ResolvedAccessory[]) {
  return option.layers.filter((layer) => {
    if (layer.place.on !== "mount") return true;
    const { accessory, layer: targetLayer } = layer.place.target;
    return resolved.some((r) => r.item.id === accessory && r.layers.some((l) => l.id === targetLayer));
  });
}

/** Options that make sense right now (e.g. "Middle" only with three screens). */
export function availableOptions(item: Accessory, resolved: readonly ResolvedAccessory[]) {
  return item.options.filter((o) => visibleLayers(o, resolved).length > 0);
}

export function resolveConfig(config: WorkspaceConfig): ResolvedWorkspace {
  const accessories: ResolvedAccessory[] = [];
  // Catalog order guarantees a required accessory is resolved before its dependants.
  for (const id of config.accessoryIds) {
    const item = getAccessory(id);
    if (!item || (item.requires && !config.accessoryIds.includes(item.requires))) continue;
    const available = availableOptions(item, accessories);
    if (available.length === 0) continue;
    const chosen = getOption(item, config.accessoryOptions[id]);
    // A remembered option that no longer fits (middle screen, now two screens) falls back.
    const option = available.includes(chosen) ? chosen : available[0];
    const layers = visibleLayers(option, accessories);
    const name =
      option.countable && layers.length > 1 ? `${option.fullName} × ${layers.length}` : option.fullName;
    accessories.push({ item, option, layers, name });
  }
  return { desk: getDesk(config.deskId), chair: getChair(config.chairId), accessories };
}

export function useWorkspaceConfig(initial: WorkspaceConfig = DEFAULT_CONFIG) {
  const [config, dispatch] = useReducer(reducer, initial);
  const selectDesk = useCallback((id: string) => dispatch({ type: "selectDesk", id }), []);
  const selectChair = useCallback((id: string) => dispatch({ type: "selectChair", id }), []);
  const toggleAccessory = useCallback(
    (id: string) => dispatch({ type: "toggleAccessory", id }),
    [],
  );
  const setAccessoryOption = useCallback(
    (id: string, optionId: string) => dispatch({ type: "setAccessoryOption", id, optionId }),
    [],
  );
  /** Restore a saved setup or start over. */
  const replaceConfig = useCallback(
    (next: WorkspaceConfig) => dispatch({ type: "replace", config: next }),
    [],
  );
  const resolved = useMemo(() => resolveConfig(config), [config]);
  return { config, resolved, selectDesk, selectChair, toggleAccessory, setAccessoryOption, replaceConfig };
}
