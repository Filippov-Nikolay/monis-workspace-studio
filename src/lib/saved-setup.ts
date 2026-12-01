import { ACCESSORIES, CATEGORIES, CHAIRS, DESKS, getDeskSize, type Category } from "./catalog";
import type { WorkspaceConfig } from "./workspace-config";

/** Bump the version if the stored shape changes incompatibly. */
export const STORAGE_KEY = "monis-workspace:v1";

export interface SavedSetup {
  config: WorkspaceConfig;
  category: Category;
  /** Night view of the room. */
  night: boolean;
}

/**
 * Reads the last setup from this browser. Anything that no longer exists in
 * the catalog (a retired desk, an unknown option) is dropped rather than trusted.
 */
export function loadSetup(): SavedSetup | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as { config?: Partial<WorkspaceConfig>; category?: string; night?: unknown };
    const c: Partial<WorkspaceConfig> = data.config ?? {};
    // null is a valid choice ("No desk"); an unknown id falls back to the default.
    const deskId = c.deskId === null ? null : (DESKS.find((d) => d.id === c.deskId)?.id ?? DESKS[0].id);
    const chairId = c.chairId === null ? null : (CHAIRS.find((ch) => ch.id === c.chairId)?.id ?? CHAIRS[0].id);
    const ids = Array.isArray(c.accessoryIds) ? c.accessoryIds : [];
    const accessoryIds = ACCESSORIES.map((a) => a.id).filter((id) => ids.includes(id));
    const accessoryOptions: Record<string, string> = {};
    for (const a of ACCESSORIES) {
      const value = c.accessoryOptions?.[a.id];
      if (a.options.some((o) => o.id === value)) accessoryOptions[a.id] = value as string;
    }
    const category = CATEGORIES.find((cat) => cat.id === data.category)?.id ?? "desk";
    const deskSize = getDeskSize(c.deskSize).id;
    return { config: { deskId, deskSize, chairId, accessoryIds, accessoryOptions }, category, night: data.night === true };
  } catch {
    return null; // private mode, blocked storage or malformed data: start fresh
  }
}

export function saveSetup(setup: SavedSetup) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(setup));
  } catch {
    // storage unavailable — the app still works, it just won't remember
  }
}

export function clearSetup() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {}
}

/**
 * Runs before the page paints (inlined in <head>). If a setup is saved, hide
 * the builder until React has restored it, so the default setup never flashes.
 * A timeout reveals the page anyway if scripts fail.
 */
export const RESTORE_GUARD_SCRIPT = `try{if(localStorage.getItem(${JSON.stringify(
  STORAGE_KEY,
)})){var d=document.documentElement;d.dataset.restoring="1";setTimeout(function(){delete d.dataset.restoring},2500)}}catch(e){}`;
