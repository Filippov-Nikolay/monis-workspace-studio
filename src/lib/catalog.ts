/**
 * Product catalog + scene placement data.
 *
 * Every scene asset is an SVG drawn in the same coordinate system as the room
 * (1 asset unit = 1 scene unit), so all items share one camera, one light
 * direction (window on the left, shadows fall right) and one scale. Asset boxes
 * include a margin for soft shadows; anchors are measured inside that box.
 *
 * Adding a product to an existing category = one entry here + one SVG in /public/scene.
 */

export const SCENE = {
  /** Furnished area: furniture coordinates live in x 0..1200, floor at y 680 (desk) / 760 (chair). */
  width: 1200,
  height: 800,
  /** The room is drawn larger than the furnished area so it can be cropped like a photo. */
  world: { x: -600, y: -400, width: 2400, height: 1400 },
  room: "/scene/room.svg",
  /**
   * What must always stay in frame. The stage scales so this box fits (contain)
   * and lets the rest of the room fill the space (cover).
   * `wide` for roomy stages, `compact` for narrow ones (phones, the summary).
   */
  framing: {
    wide: { x: 0, y: 40, width: 1200, height: 760 },
    compact: { x: 240, y: 140, width: 760, height: 660 },
  },
} as const;

/** Stacking order of scene groups. Accessories add their own `z` on top of the base. */
export const LAYER_Z = {
  desk: 10,
  accessory: 20,
  chair: 40,
} as const;

export type Category = "desk" | "chair" | "accessory";
export type SurfaceSlot = "left" | "center" | "right";

/** Placement of an asset in scene units (top-left corner + size). */
export interface SceneBox {
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface BaseProduct {
  /** Stable id, used in the configuration. Never reuse or rename. */
  id: string;
  name: string;
  detail: string;
  /** Thumbnail shown on the card — the very same drawing that appears in the room. */
  thumbnail: string;
}

export interface Desk extends BaseProduct {
  category: "desk";
  scene: SceneBox & {
    /** Where accessories stand: y of the tabletop and x of each slot, in scene units. */
    surface: { y: number; slots: Record<SurfaceSlot, number> };
  };
}

export interface Chair extends BaseProduct {
  category: "chair";
  /** Chairs are drawn so their feet land on the same floor line (y = 760). */
  scene: SceneBox;
}

export interface Accessory extends BaseProduct {
  category: "accessory";
  scene: {
    src: string;
    width: number;
    height: number;
    slot: SurfaceSlot;
    /** Point inside the asset that touches the tabletop. */
    anchor: { x: number; y: number };
    /** Order inside the accessory group. */
    z: number;
  };
}

export type Product = Desk | Chair | Accessory;

export const DESKS: readonly Desk[] = [
  {
    id: "linden-oak-desk",
    category: "desk",
    name: "Linden Oak Desk",
    detail: "Light oak, slim tapered legs",
    thumbnail: "/scene/desks/oak-desk.svg",
    scene: {
      src: "/scene/desks/oak-desk.svg",
      x: 250,
      y: 370,
      width: 700,
      height: 342,
      surface: { y: 387, slots: { left: 344, center: 600, right: 846 } },
    },
  },
  {
    id: "graphite-lift-desk",
    category: "desk",
    name: "Graphite Lift Desk",
    detail: "Height-adjustable, steel frame",
    thumbnail: "/scene/desks/graphite-lift-desk.svg",
    scene: {
      src: "/scene/desks/graphite-lift-desk.svg",
      x: 230,
      y: 362,
      width: 740,
      height: 354,
      surface: { y: 379, slots: { left: 330, center: 600, right: 866 } },
    },
  },
  {
    id: "teak-drawer-desk",
    category: "desk",
    name: "Teak Drawer Desk",
    detail: "Solid teak with a drawer",
    thumbnail: "/scene/desks/teak-drawer-desk.svg",
    scene: {
      src: "/scene/desks/teak-drawer-desk.svg",
      x: 270,
      y: 382,
      width: 660,
      height: 330,
      surface: { y: 399, slots: { left: 362, center: 600, right: 830 } },
    },
  },
];

export const CHAIRS: readonly Chair[] = [
  {
    id: "cloud-boucle-chair",
    category: "chair",
    name: "Cloud Bouclé Chair",
    detail: "Soft cream bouclé, oak legs",
    thumbnail: "/scene/chairs/boucle-chair.svg",
    scene: { src: "/scene/chairs/boucle-chair.svg", x: 490, y: 322, width: 340, height: 472 },
  },
  {
    id: "graphite-ergo-chair",
    category: "chair",
    name: "Graphite Ergo Chair",
    detail: "Mesh back, lumbar support",
    thumbnail: "/scene/chairs/ergo-chair.svg",
    scene: { src: "/scene/chairs/ergo-chair.svg", x: 480, y: 273, width: 360, height: 516 },
  },
  {
    id: "canggu-rattan-chair",
    category: "chair",
    name: "Canggu Rattan Chair",
    detail: "Teak frame, woven cane back",
    thumbnail: "/scene/chairs/rattan-chair.svg",
    scene: { src: "/scene/chairs/rattan-chair.svg", x: 502, y: 318, width: 316, height: 476 },
  },
];

export const ACCESSORIES: readonly Accessory[] = [
  {
    id: "monitor-27",
    category: "accessory",
    name: "27-inch 4K Monitor",
    detail: "Aluminium stand",
    thumbnail: "/scene/accessories/monitor.svg",
    scene: {
      src: "/scene/accessories/monitor.svg",
      width: 330,
      height: 256,
      slot: "center",
      anchor: { x: 165, y: 239 },
      z: 1,
    },
  },
  {
    id: "brass-desk-lamp",
    category: "accessory",
    name: "Brass Desk Lamp",
    detail: "Warm, adjustable light",
    thumbnail: "/scene/accessories/desk-lamp.svg",
    scene: {
      src: "/scene/accessories/desk-lamp.svg",
      width: 236,
      height: 244,
      slot: "left",
      anchor: { x: 80, y: 227 },
      z: 2,
    },
  },
  {
    id: "pothos-plant",
    category: "accessory",
    name: "Pothos Desk Plant",
    detail: "Ceramic pot, easy care",
    thumbnail: "/scene/accessories/plant.svg",
    scene: {
      src: "/scene/accessories/plant.svg",
      width: 210,
      height: 226,
      slot: "right",
      anchor: { x: 108, y: 210 },
      z: 2,
    },
  },
];

export const CATEGORIES: readonly { id: Category; label: string; items: readonly Product[] }[] = [
  { id: "desk", label: "Desk", items: DESKS },
  { id: "chair", label: "Chair", items: CHAIRS },
  { id: "accessory", label: "Accessories", items: ACCESSORIES },
];

const byId = <T extends Product>(list: readonly T[]) => new Map(list.map((p) => [p.id, p]));
const DESK_BY_ID = byId(DESKS);
const CHAIR_BY_ID = byId(CHAIRS);
const ACCESSORY_BY_ID = byId(ACCESSORIES);

export const getDesk = (id: string): Desk => DESK_BY_ID.get(id) ?? DESKS[0];
export const getChair = (id: string): Chair => CHAIR_BY_ID.get(id) ?? CHAIRS[0];
export const getAccessory = (id: string): Accessory | undefined => ACCESSORY_BY_ID.get(id);

/** Every asset the scene can show — preloaded so a swap never waits for the network. */
export const ALL_SCENE_ASSETS: readonly string[] = [
  SCENE.room,
  ...DESKS.map((d) => d.scene.src),
  ...CHAIRS.map((c) => c.scene.src),
  ...ACCESSORIES.map((a) => a.scene.src),
];

/** Places an accessory on a desk: its anchor point lands on the desk's slot. */
export function placeAccessory(accessory: Accessory, desk: Desk): Omit<SceneBox, "src"> {
  const { surface } = desk.scene;
  const { anchor, width, height, slot } = accessory.scene;
  return {
    x: surface.slots[slot] - anchor.x,
    y: surface.y - anchor.y,
    width,
    height,
  };
}
