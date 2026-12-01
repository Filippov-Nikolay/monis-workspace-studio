import {
  ACCESSORIES,
  CHAIRS,
  DESKS,
  LAYER_Z,
  type AccessoryLayer,
  type Desk,
  type FloorSpot,
  type SurfaceSlot,
} from "./catalog";
import type { ResolvedWorkspace } from "./workspace-config";

/** One positioned drawing in the room. */
export interface SceneLayer {
  /** Stable key: the same thing keeps its key, so it moves instead of re-appearing. */
  id: string;
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
  z: number;
  flip?: boolean;
  /** Gets a soft moonlit rim at night so its silhouette reads against the dark wall. */
  rim?: boolean;
  /** Night light drawn on the same canvas (see AccessoryLayer.glow). */
  glow?: string;
  /** Glides to a new position (accessories follow the tabletop when the desk changes). */
  moves?: boolean;
}

const accessoryLayerKey = (accessoryId: string, layerId: string) => `${accessoryId}:${layerId}`;

/**
 * Every layer key the scene can ever show, in paint order. Rendering always
 * walks this list, so DOM order never changes and no layer is re-mounted.
 */
export const LAYER_ORDER: readonly string[] = [
  ...DESKS.flatMap((d) => d.sizes.map((size) => `desk:${d.id}:${size}`)),
  ...new Set(ACCESSORIES.flatMap((a) => a.options.flatMap((o) => o.layers.map((l) => accessoryLayerKey(a.id, l.id))))),
  ...CHAIRS.map((c) => `chair:${c.id}`),
];

/** Anchor/mount x inside an asset, mirrored when the asset is flipped. */
const pointX = (layer: AccessoryLayer, x: number) => (layer.flip ? layer.width - x : x);

function placeOnDesk(layer: AccessoryLayer, desk: Desk, occupied: ReadonlySet<SurfaceSlot | FloorSpot>) {
  // (only called with a desk: without one, accessories are not resolved at all)
  const { place } = layer;
  let x = 0;
  let y = 0;
  if (place.on === "surface") {
    const yields = place.yieldTo && occupied.has(place.yieldTo.slot);
    x = desk.scene.surface.slots[place.slot] + (place.dx ?? 0) + (yields ? place.yieldTo!.dx : 0);
    y = desk.scene.surface.y + (place.dy ?? 0);
  } else if (place.on === "floor") {
    const yields = place.yieldTo && occupied.has(place.yieldTo.spot);
    x = desk.scene.floor.spots[place.spot] + (place.dx ?? 0) + (yields ? place.yieldTo!.dx : 0);
    y = desk.scene.floor.y + (yields ? (place.yieldTo!.dy ?? 0) : 0);
  }
  return { x: x - pointX(layer, layer.anchor.x), y: y - layer.anchor.y };
}

/** Turns a configuration into positioned layers, grouped by how they swap. */
export function buildScene({ desk, deskSize, chair, accessories }: ResolvedWorkspace) {
  const active = accessories.flatMap(({ item, layers }) =>
    layers.map((layer) => ({ accessoryId: item.id, layer })),
  );
  const placed = new Map<string, { layer: AccessoryLayer; x: number; y: number }>();
  const present = new Set(accessories.map((a) => a.item.id));

  const toSceneLayer = (
    accessoryId: string,
    layer: AccessoryLayer,
    pos: { x: number; y: number },
  ): SceneLayer => {
    const id = accessoryLayerKey(accessoryId, layer.id);
    placed.set(id, { layer, ...pos });
    return {
      id,
      src: layer.srcWhen && present.has(layer.srcWhen.accessory) ? layer.srcWhen.src : layer.src,
      width: layer.width,
      height: layer.height,
      ...pos,
      z: (layer.place.on === "floor" ? LAYER_Z.floor : LAYER_Z.accessory) + layer.z,
      flip: layer.flip,
      glow: layer.glow,
      moves: true,
    };
  };

  // Things standing on the desk or the floor first…
  const standing = active
    .filter(({ layer }) => layer.place.on !== "mount")
    .map(({ accessoryId, layer }) => {
      // Slots and floor spots taken by *other* accessories decide whether this one steps aside.
      const occupied = new Set<SurfaceSlot | FloorSpot>(
        active.flatMap((a) => {
          if (a.accessoryId === accessoryId) return [];
          if (a.layer.place.on === "surface") return [a.layer.place.slot];
          if (a.layer.place.on === "floor") return [a.layer.place.spot];
          return [];
        }),
      );
      return toSceneLayer(accessoryId, layer, placeOnDesk(layer, desk!, occupied));
    });

  // …then things clipped onto them (light bars on screens).
  const mounted = active.flatMap(({ accessoryId, layer }) => {
    if (layer.place.on !== "mount") return [];
    const target = placed.get(accessoryLayerKey(layer.place.target.accessory, layer.place.target.layer));
    const mount = target?.layer.mount;
    if (!target || !mount) return [];
    const onTarget = { ...layer, flip: target.layer.flip };
    return [
      toSceneLayer(accessoryId, onTarget, {
        x: target.x + pointX(target.layer, mount.x) - pointX(onTarget, layer.anchor.x),
        y: target.y + mount.y - layer.anchor.y,
      }),
    ];
  });

  return {
    // Keyed by size too, so a longer desk crossfades in instead of jumping.
    desk: desk ? ({ id: `desk:${desk.id}:${deskSize.id}`, ...desk.scene, z: LAYER_Z.desk, rim: true } satisfies SceneLayer) : null,
    chair: chair ? ({ id: `chair:${chair.id}`, ...chair.scene, z: LAYER_Z.chair, rim: true } satisfies SceneLayer) : null,
    accessories: [...standing, ...mounted],
  };
}
