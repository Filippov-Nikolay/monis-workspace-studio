/**
 * Product catalog + scene placement data.
 *
 * Every scene asset is an SVG drawn in the same coordinate system as the room
 * (1 asset unit = 1 scene unit), so all items share one camera, one light
 * direction (window on the left, shadows fall right) and one scale. Asset boxes
 * include a margin for soft shadows; anchors are measured inside that box.
 *
 * Adding a product to an existing category = one entry here + its SVG in /public/scene.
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

/** Stacking order of scene groups. Accessories add their own `z` on top of their base. */
export const LAYER_Z = {
  desk: 10,
  /** Things standing on the floor around the desk (in front of it, behind the chair). */
  floor: 15,
  /** Things standing on the tabletop. */
  accessory: 20,
  chair: 40,
} as const;

export type Category = "desk" | "chair" | "accessory";
/** Named spots on a tabletop; each desk gives their x. */
export type SurfaceSlot = "left" | "center" | "right" | "edgeRight";
/** Named spots on the floor around a desk; each desk gives their x. */
export type FloorSpot = "under" | "beside";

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
    /** Where accessories stand on the tabletop (scene units). */
    surface: { y: number; slots: Record<SurfaceSlot, number> };
    /** Where floor-standing accessories go around this desk (scene units). */
    floor: { y: number; spots: Record<FloorSpot, number> };
  };
}

export interface Chair extends BaseProduct {
  category: "chair";
  /** Chairs are drawn so their feet land on the same floor line (y = 760). */
  scene: SceneBox;
}

export type LayerPlacement =
  | {
      on: "surface";
      slot: SurfaceSlot;
      dx?: number;
      /** Step aside when another active item occupies `slot` (e.g. the plant makes room for a PC). */
      yieldTo?: { slot: SurfaceSlot; dx: number };
    }
  | { on: "floor"; spot: FloorSpot; dx?: number }
  /** Clipped onto another accessory's layer (a light bar on a given screen). */
  | { on: "mount"; target: { accessory: string; layer: string } };

/** One drawing in the room. An accessory option can show several (e.g. three screens). */
export interface AccessoryLayer {
  /**
   * Stable within the accessory. Options that share a layer id move that layer
   * instead of swapping it (2 → 3 screens slides the side screens outwards).
   */
  id: string;
  src: string;
  width: number;
  height: number;
  /** Point inside the asset that touches the tabletop or the floor. */
  anchor: { x: number; y: number };
  place: LayerPlacement;
  /** Order inside the accessory group. */
  z: number;
  /** Mirror horizontally (right-hand screen of a pair). */
  flip?: boolean;
  /** Where things can be clipped on (top centre of a screen), inside the asset. */
  mount?: { x: number; y: number };
}

export interface AccessoryOption {
  id: string;
  /** Short label for the option chip. */
  label: string;
  /** Exact name of what you rent with this option, used in the summary. */
  fullName: string;
  /** Add "× n" to the name when the option ends up showing several pieces. */
  countable?: boolean;
  layers: readonly AccessoryLayer[];
}

export interface Accessory extends BaseProduct {
  category: "accessory";
  /** Name of the choice, shown when there is more than one option ("Screens", "Placement"). */
  optionsLabel?: string;
  /** The first option is the default. */
  options: readonly [AccessoryOption, ...AccessoryOption[]];
  /** Another accessory this one attaches to; it is added / removed together. */
  requires?: string;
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
      surface: { y: 387, slots: { left: 344, center: 600, right: 846, edgeRight: 856 } },
      floor: { y: 690, spots: { under: 800, beside: 962 } },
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
      surface: { y: 379, slots: { left: 330, center: 600, right: 866, edgeRight: 876 } },
      floor: { y: 690, spots: { under: 782, beside: 984 } },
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
      surface: { y: 399, slots: { left: 362, center: 600, right: 830, edgeRight: 836 } },
      floor: { y: 690, spots: { under: 786, beside: 944 } },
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

/* Shared drawings, reused by several options. */
const MONITOR_27 = {
  src: "/scene/accessories/monitor.svg",
  width: 330,
  height: 256,
  anchor: { x: 165, y: 239 },
  mount: { x: 165, y: 20 },
};
const MONITOR_24 = {
  src: "/scene/accessories/monitor-24.svg",
  width: 276,
  height: 236,
  anchor: { x: 138, y: 219 },
  mount: { x: 138, y: 20 },
};
// Side screens are turned towards the user: a little narrower, case edge on the outer side.
// Each shows its own part of a shared panorama, so they are separate drawings, not mirrors.
const MONITOR_24_LEFT = {
  src: "/scene/accessories/monitor-24-left.svg",
  width: 267,
  height: 236,
  anchor: { x: 137, y: 219 },
  mount: { x: 137, y: 20 },
};
const MONITOR_24_RIGHT = {
  src: "/scene/accessories/monitor-24-right.svg",
  width: 267,
  height: 236,
  anchor: { x: 130, y: 219 },
  mount: { x: 130, y: 20 },
};
/** A light bar clipped on one of the monitor layers ("main", "left", "center", "right"). */
const lightBarOn = (screen: string): AccessoryLayer => ({
  id: `bar-${screen}`,
  src: "/scene/accessories/monitor-light-bar.svg",
  width: 260,
  height: 110,
  anchor: { x: 130, y: 29 },
  place: { on: "mount", target: { accessory: "monitors", layer: screen } },
  z: 3,
});
const PC_TOWER = { id: "tower", src: "/scene/accessories/pc-tower.svg", width: 170, height: 236, anchor: { x: 90, y: 212 } };

export const ACCESSORIES: readonly Accessory[] = [
  {
    id: "monitors",
    category: "accessory",
    name: "4K Monitors",
    detail: "One, two or three screens",
    thumbnail: "/scene/accessories/monitor.svg",
    optionsLabel: "Screens",
    options: [
      {
        id: "single",
        label: "1",
        fullName: "27-inch 4K Monitor",
        layers: [{ id: "main", ...MONITOR_27, place: { on: "surface", slot: "center" }, z: 1 }],
      },
      {
        id: "dual",
        label: "2",
        fullName: "2 × 24-inch 4K Monitors",
        layers: [
          { id: "left", ...MONITOR_24_LEFT, place: { on: "surface", slot: "center", dx: -104 }, z: 1 },
          { id: "right", ...MONITOR_24_RIGHT, place: { on: "surface", slot: "center", dx: 104 }, z: 1 },
        ],
      },
      {
        id: "triple",
        label: "3",
        fullName: "3 × 24-inch 4K Monitors",
        layers: [
          { id: "left", ...MONITOR_24_LEFT, place: { on: "surface", slot: "center", dx: -212 }, z: 1 },
          { id: "center", ...MONITOR_24, place: { on: "surface", slot: "center" }, z: 2 },
          { id: "right", ...MONITOR_24_RIGHT, place: { on: "surface", slot: "center", dx: 212 }, z: 1 },
        ],
      },
    ],
  },
  {
    id: "monitor-light-bar",
    category: "accessory",
    name: "Monitor Light Bar",
    detail: "Clips on a screen, no glare",
    thumbnail: "/scene/accessories/monitor-light-bar.svg",
    requires: "monitors",
    optionsLabel: "Screen",
    options: [
      {
        id: "all",
        label: "All",
        fullName: "Monitor Light Bar",
        countable: true,
        layers: (["main", "left", "center", "right"] as const).map((screen) => lightBarOn(screen)),
      },
      { id: "left", label: "Left", fullName: "Monitor Light Bar, left screen", layers: [lightBarOn("left")] },
      { id: "center", label: "Middle", fullName: "Monitor Light Bar, middle screen", layers: [lightBarOn("center")] },
      { id: "right", label: "Right", fullName: "Monitor Light Bar, right screen", layers: [lightBarOn("right")] },
    ],
  },
  {
    id: "pc-tower",
    category: "accessory",
    name: "Workstation PC",
    detail: "Quiet mid-tower with Wi-Fi",
    thumbnail: "/scene/accessories/pc-tower.svg",
    optionsLabel: "Placement",
    options: [
      {
        id: "under",
        label: "Under",
        fullName: "Workstation PC, under the desk",
        layers: [{ ...PC_TOWER, place: { on: "floor", spot: "under" }, z: 0 }],
      },
      {
        id: "beside",
        label: "Beside",
        fullName: "Workstation PC, beside the desk",
        layers: [{ ...PC_TOWER, place: { on: "floor", spot: "beside" }, z: 0 }],
      },
      {
        id: "on-desk",
        label: "On desk",
        fullName: "Workstation PC, on the desk",
        layers: [{ ...PC_TOWER, place: { on: "surface", slot: "edgeRight" }, z: 2 }],
      },
    ],
  },
  {
    id: "brass-desk-lamp",
    category: "accessory",
    name: "Architect Desk Lamp",
    detail: "Brass arms, warm light",
    thumbnail: "/scene/accessories/desk-lamp.svg",
    options: [
      {
        id: "default",
        label: "Lamp",
        fullName: "Architect Desk Lamp",
        layers: [
          {
            id: "lamp",
            src: "/scene/accessories/desk-lamp.svg",
            width: 250,
            height: 260,
            anchor: { x: 70, y: 236 },
            place: { on: "surface", slot: "left" },
            z: 4,
          },
        ],
      },
    ],
  },
  {
    id: "pothos-plant",
    category: "accessory",
    name: "Pothos Desk Plant",
    detail: "Ceramic pot, easy care",
    thumbnail: "/scene/accessories/plant.svg",
    options: [
      {
        id: "default",
        label: "Plant",
        fullName: "Pothos Desk Plant",
        layers: [
          {
            id: "plant",
            src: "/scene/accessories/plant.svg",
            width: 210,
            height: 226,
            anchor: { x: 108, y: 210 },
            place: { on: "surface", slot: "right", yieldTo: { slot: "edgeRight", dx: -96 } },
            z: 4,
          },
        ],
      },
    ],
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
export const getOption = (accessory: Accessory, optionId: string | undefined): AccessoryOption =>
  accessory.options.find((o) => o.id === optionId) ?? accessory.options[0];

/** Every asset the scene can show — preloaded so a swap never waits for the network. */
export const ALL_SCENE_ASSETS: readonly string[] = [
  ...new Set([
    SCENE.room,
    ...DESKS.map((d) => d.scene.src),
    ...CHAIRS.map((c) => c.scene.src),
    ...ACCESSORIES.flatMap((a) => a.options.flatMap((o) => o.layers.map((l) => l.src))),
  ]),
];
