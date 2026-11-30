import { useCallback, useMemo, useReducer } from "react";
import {
  ACCESSORIES,
  CHAIRS,
  DESKS,
  getAccessory,
  getChair,
  getDesk,
  type Accessory,
  type Chair,
  type Desk,
} from "./catalog";

/** The single source of truth for what the user has built. */
export interface WorkspaceConfig {
  deskId: string;
  chairId: string;
  /** Kept in catalog order so the scene, cards and summary list items the same way. */
  accessoryIds: readonly string[];
}

export const DEFAULT_CONFIG: WorkspaceConfig = {
  deskId: DESKS[0].id,
  chairId: CHAIRS[0].id,
  accessoryIds: [],
};

type Action =
  | { type: "selectDesk"; id: string }
  | { type: "selectChair"; id: string }
  | { type: "toggleAccessory"; id: string };

function reducer(state: WorkspaceConfig, action: Action): WorkspaceConfig {
  switch (action.type) {
    case "selectDesk":
      return state.deskId === action.id ? state : { ...state, deskId: action.id };
    case "selectChair":
      return state.chairId === action.id ? state : { ...state, chairId: action.id };
    case "toggleAccessory": {
      const has = state.accessoryIds.includes(action.id);
      const next = ACCESSORIES.map((a) => a.id).filter((id) =>
        id === action.id ? !has : state.accessoryIds.includes(id),
      );
      return { ...state, accessoryIds: next };
    }
  }
}

/** Configuration resolved to catalog items — what every view actually renders. */
export interface ResolvedWorkspace {
  desk: Desk;
  chair: Chair;
  accessories: Accessory[];
}

export function resolveConfig(config: WorkspaceConfig): ResolvedWorkspace {
  return {
    desk: getDesk(config.deskId),
    chair: getChair(config.chairId),
    accessories: config.accessoryIds
      .map(getAccessory)
      .filter((a): a is Accessory => a !== undefined),
  };
}

export function useWorkspaceConfig(initial: WorkspaceConfig = DEFAULT_CONFIG) {
  const [config, dispatch] = useReducer(reducer, initial);
  const selectDesk = useCallback((id: string) => dispatch({ type: "selectDesk", id }), []);
  const selectChair = useCallback((id: string) => dispatch({ type: "selectChair", id }), []);
  const toggleAccessory = useCallback(
    (id: string) => dispatch({ type: "toggleAccessory", id }),
    [],
  );
  const resolved = useMemo(() => resolveConfig(config), [config]);
  return { config, resolved, selectDesk, selectChair, toggleAccessory };
}
