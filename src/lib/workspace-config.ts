import { useCallback, useMemo, useReducer } from "react";
import {
  ACCESSORIES,
  CHAIRS,
  DESKS,
  getAccessory,
  getChair,
  deskLengthCm,
  getDesk,
  getOption,
  fitDeskSize,
  getDeskSize,
  sizedDesk,
  MOUNT_NEEDS,
  type Accessory,
  type AccessoryLayer,
  type AccessoryOption,
  type Chair,
  type Desk,
} from "./catalog";

/** The single source of truth for what the user has built. */
export interface WorkspaceConfig {
  /** null = "No desk" / "No chair": the user has their own or doesn't need one. */
  deskId: string | null;
  /**
   * Wished-for desk length: "standard" | "xl" | "xxl". Kept when switching desks;
   * a desk not made in it gets its closest shorter size.
   */
  deskSize: string;
  chairId: string | null;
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
  deskSize: "standard",
  chairId: CHAIRS[0].id,
  accessoryIds: [],
  accessoryOptions: {},
};

type Action =
  | { type: "selectDesk"; id: string | null }
  | { type: "setDeskSize"; size: string }
  | { type: "selectChair"; id: string | null }
  | { type: "clearAccessories" }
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
    case "setDeskSize":
      return state.deskSize === action.size ? state : { ...state, deskSize: action.size };
    case "clearAccessories":
      return state.accessoryIds.length ? { ...state, accessoryIds: [] } : state;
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
  /** The desk at the chosen length (wider drawing, slots moved out). */
  desk: Desk | null;
  deskSize: ReturnType<typeof getDeskSize>;
  chair: Chair | null;
  accessories: ResolvedAccessory[];
}

/** Screens on the desk so far. */
export const screenCount = (resolved: readonly ResolvedAccessory[]) =>
  resolved.reduce((n, r) => n + (r.option.screens ?? 0), 0);

/** Layers of an option that can be shown, given the accessories resolved so far. */
function visibleLayers(option: AccessoryOption, resolved: readonly ResolvedAccessory[]) {
  const screens = screenCount(resolved);
  return option.layers.filter((layer) => {
    if (layer.screens !== undefined && layer.screens !== screens) return false;
    if (layer.screensAtLeast !== undefined && screens < layer.screensAtLeast) return false;
    if (layer.screensAtMost !== undefined && screens > layer.screensAtMost) return false;
    if (layer.place.on !== "mount") return true;
    const { accessory, layer: targetLayer } = layer.place.target;
    return resolved.some((r) => r.item.id === accessory && r.layers.some((l) => l.id === targetLayer));
  });
}

/** Why an option doesn't fit this desk / these screens, or null if it does. */
function misfit(option: AccessoryOption, desk: Desk | null, resolved: readonly ResolvedAccessory[]): string | null {
  // Everything stands on, under or next to the desk (or on something that does).
  if (!desk) return "needs a desk";
  const { mount, maxPerArm, deskForScreens } = option.fits ?? {};
  if (deskForScreens && screenCount(resolved) >= deskForScreens.screens && deskLengthCm(desk) < deskForScreens.minCm)
    return `needs a desk of ${deskForScreens.minCm} cm or longer beside ${deskForScreens.screens} screens`;
  if (mount && !desk.mounts.includes(mount)) return `${desk.name} has no ${MOUNT_NEEDS[mount].replace(/^a /, "")}`;
  if (maxPerArm !== undefined) {
    const heaviest = Math.max(0, ...visibleLayers(option, resolved).map((l) => l.holds ?? 0));
    if (heaviest > maxPerArm) return `holds up to ${maxPerArm} screens per arm`;
  }
  return null;
}

export interface OptionChoice {
  option: AccessoryOption;
  /** Set when the option exists but doesn't fit — shown disabled with this reason. */
  reason: string | null;
}

/**
 * Options to offer for an accessory right now. Options that make no sense
 * (a "Middle" light bar without three screens) are left out; options that
 * don't fit the desk or screen count are kept, with the reason.
 */
export function optionChoices(item: Accessory, resolved: readonly ResolvedAccessory[], desk: Desk | null): OptionChoice[] {
  return item.options.flatMap((option): OptionChoice[] => {
    const reason = misfit(option, desk, resolved);
    if (reason) return [{ option, reason }];
    return visibleLayers(option, resolved).length > 0 ? [{ option, reason: null }] : [];
  });
}

export function resolveConfig(config: WorkspaceConfig): ResolvedWorkspace {
  const desk = config.deskId ? sizedDesk(getDesk(config.deskId), config.deskSize) : null;
  const accessories: ResolvedAccessory[] = [];
  // Catalog order guarantees a required accessory is resolved before its dependants.
  for (const id of config.accessoryIds) {
    const item = getAccessory(id);
    if (!item || (item.requires && !config.accessoryIds.includes(item.requires))) continue;
    const available = optionChoices(item, accessories, desk)
      .filter((c) => !c.reason)
      .map((c) => c.option);
    if (available.length === 0) continue;
    const chosen = getOption(item, config.accessoryOptions[id]);
    // A remembered option that no longer fits (middle screen with two screens, a clamp on
    // the teak desk) falls back to the first that does; if none fits, the item sits out.
    const option = available.includes(chosen) ? chosen : available[0];
    const layers = visibleLayers(option, accessories);
    const name =
      option.countable && layers.length > 1 ? `${option.fullName} × ${layers.length}` : option.fullName;
    accessories.push({ item, option, layers, name });
  }
  return {
    desk,
    // The size actually applied to this desk (may be shorter than the wish).
    deskSize: desk ? fitDeskSize(getDesk(config.deskId!), config.deskSize) : getDeskSize(config.deskSize),
    chair: config.chairId ? getChair(config.chairId) : null,
    accessories,
  };
}

/**
 * Choices for an accessory as if it were added now — including whatever it
 * brings along (an arm adds the monitors it needs), so availability is judged
 * on the setup the user would actually get.
 */
export function previewChoices(config: WorkspaceConfig, itemId: string): OptionChoice[] {
  const item = getAccessory(itemId);
  if (!item) return [];
  const preview = resolveConfig({ ...config, accessoryIds: withAccessory(config.accessoryIds, itemId, true) });
  const before = preview.accessories.slice(0, Math.max(0, preview.accessories.findIndex((a) => a.item.id === itemId)));
  const context = preview.accessories.some((a) => a.item.id === itemId) ? before : preview.accessories;
  return optionChoices(item, context, preview.desk);
}

export function useWorkspaceConfig(initial: WorkspaceConfig = DEFAULT_CONFIG) {
  const [config, dispatch] = useReducer(reducer, initial);
  const selectDesk = useCallback((id: string | null) => dispatch({ type: "selectDesk", id }), []);
  const selectChair = useCallback((id: string | null) => dispatch({ type: "selectChair", id }), []);
  const clearAccessories = useCallback(() => dispatch({ type: "clearAccessories" }), []);
  const setDeskSize = useCallback((size: string) => dispatch({ type: "setDeskSize", size }), []);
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
  return {
    config,
    resolved,
    selectDesk,
    selectChair,
    setDeskSize,
    clearAccessories,
    toggleAccessory,
    setAccessoryOption,
    replaceConfig,
  };
}
