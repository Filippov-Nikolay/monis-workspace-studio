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
  /** Night: the same room without sunlight, plus the light that stays bright (moon, moonlight). */
  roomNight: "/scene/room-night.svg",
  roomNightGlow: "/scene/room-night-glow.svg",
  /**
   * What must always stay in frame. The stage scales so this box fits (contain)
   * and lets the rest of the room fill the space (cover).
   * `wide` for roomy stages, `compact` for narrow ones (phones, the summary).
   */
  framing: {
    wide: { x: 0, y: 40, width: 1200, height: 760 },
    compact: { x: 232, y: 140, width: 800, height: 660 },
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
/** Floor spots: under the desk, beside it (right, for a PC), and just past its left / right end. */
export type FloorSpot = "under" | "beside" | "leftEnd" | "rightEnd";
/** Ways a monitor arm can be fixed to a desk. */
export type MountType = "clamp" | "grommet";

export const MOUNT_NEEDS: Record<MountType, string> = {
  clamp: "a free back edge for a clamp",
  grommet: "a cable hole for a grommet",
};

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
  /** Section the card is listed under when a category is long (e.g. "Screens"). */
  group?: string;
  /** Thumbnail shown on the card — the very same drawing that appears in the room. */
  thumbnail: string;
}

export interface Desk extends BaseProduct {
  category: "desk";
  /** How a monitor arm can be fixed to this desk (an apron or drawer can block a clamp). */
  mounts: readonly MountType[];
  /** Lengths this desk is made in (first = its standard length). */
  sizes: readonly DeskSizeId[];
  scene: SceneBox & {
    /** Where accessories stand on the tabletop (scene units). */
    surface: { y: number; slots: Record<SurfaceSlot, number> };
    /** Where floor-standing accessories go around this desk (scene units). */
    floor: { y: number; spots: Record<FloorSpot, number> };
  };
}

export interface Chair extends BaseProduct {
  category: "chair";
  /**
   * Chairs are drawn so their feet land on the same floor line (y = 760). They
   * stand pulled out to the right, like in a room photo, so the front of the
   * desk (keyboard, mouse) stays in view.
   */
  scene: SceneBox;
}

export type LayerPlacement =
  | {
      on: "surface";
      slot: SurfaceSlot;
      dx?: number;
      /** Towards the front edge of the tabletop (+) or the back (−); front-row items like a keyboard. */
      dy?: number;
      /** Step aside when another active item occupies `slot` (e.g. the plant makes room for a PC). */
      yieldTo?: { slot: SurfaceSlot; dx: number };
    }
  | {
      on: "floor";
      spot: FloorSpot;
      dx?: number;
      /**
       * Step aside when another active item stands on `spot`: dx sideways, dy further
       * back (−) — a floor light tucks in behind a PC standing beside the desk.
       */
      yieldTo?: { spot: FloorSpot; dx: number; dy?: number };
    }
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
  /** Use another drawing while an accessory is in the setup (a screen loses its stand on an arm). */
  srcWhen?: { accessory: string; src: string };
  /** Show only when the setup has exactly this many screens (arm drawings per screen count). */
  screens?: number;
  /** Show only from / up to this many screens (the lamp folds down when screens fill the desk). */
  screensAtLeast?: number;
  screensAtMost?: number;
  /**
   * Light this item gives off at night: a drawing on the same canvas (so it needs
   * no placement of its own), drawn over the darkened room.
   */
  glow?: string;
  /** Screens this piece carries (a dual arm holds 2) — checked against the option's `maxPerArm`. */
  holds?: number;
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
  /** Colour swatch shown instead of a text label in the option picker. */
  swatch?: string;
  /** Screens this option puts on the desk (monitors). */
  screens?: number;
  /** Compatibility: what the desk must offer and how many screens one piece may carry. */
  fits?: {
    mount?: MountType;
    maxPerArm?: number;
    /**
     * Needs a desk at least this long once the setup has this many screens
     * (a tower beside three screens needs a long desk).
     */
    deskForScreens?: { screens: number; minCm: number };
  };
  /** Position on each facet of the accessory, e.g. { mount: "clamp", arms: "each" }. */
  facets?: Readonly<Record<string, string>>;
  layers: readonly AccessoryLayer[];
}

/** An independent choice within an accessory (an arm's mount and its layout). */
export interface Facet {
  id: string;
  label: string;
  values: readonly { id: string; label: string; hint: string; swatch?: string }[];
}

export interface Accessory extends BaseProduct {
  category: "accessory";
  /** Name of the choice, shown when there is more than one option ("Screens", "Placement"). */
  optionsLabel?: string;
  /** The first option is the default. */
  options: readonly [AccessoryOption, ...AccessoryOption[]];
  /** Another accessory this one attaches to; it is added / removed together. */
  requires?: string;
  /**
   * When set, options are the combinations of these facets and the UI shows one
   * choice row per facet instead of a single row of options.
   */
  facets?: readonly Facet[];
  /** How facets are chosen: a grouped dropdown (many combinations) or one chip row per facet. */
  facetPicker?: "select" | "chips";
}

export type Product = Desk | Chair | Accessory;

export const DESKS: readonly Desk[] = [
  {
    id: "linden-oak-desk",
    category: "desk",
    name: "Linden Oak Desk",
    detail: "Light oak, slim tapered legs",
    thumbnail: "/scene/desks/oak-desk.svg",
    mounts: ["clamp"],
    // Light top on slim legs: made up to 175 cm.
    sizes: ["standard", "xl"],
    scene: {
      src: "/scene/desks/oak-desk.svg",
      x: 250,
      y: 370,
      width: 700,
      height: 342,
      surface: { y: 387, slots: { left: 344, center: 600, right: 846, edgeRight: 856 } },
      floor: { y: 690, spots: { under: 420, beside: 962, leftEnd: 252, rightEnd: 948 } },
    },
  },
  {
    id: "graphite-lift-desk",
    category: "desk",
    name: "Graphite Lift Desk",
    detail: "Height-adjustable, steel frame",
    thumbnail: "/scene/desks/graphite-lift-desk.svg",
    mounts: ["clamp", "grommet"],
    // The lift frame takes tops from 165 to 205 cm.
    sizes: ["standard", "xl", "xxl"],
    scene: {
      src: "/scene/desks/graphite-lift-desk.svg",
      x: 230,
      y: 362,
      width: 740,
      height: 354,
      surface: { y: 379, slots: { left: 330, center: 600, right: 866, edgeRight: 876 } },
      floor: { y: 690, spots: { under: 452, beside: 984, leftEnd: 232, rightEnd: 968 } },
    },
  },
  {
    id: "teak-drawer-desk",
    category: "desk",
    name: "Teak Drawer Desk",
    detail: "Solid teak with a drawer",
    thumbnail: "/scene/desks/teak-drawer-desk.svg",
    // A deep apron and drawer run all round the top: no room for a clamp, no cable hole.
    mounts: [],
    // Solid teak with a drawer: one size only.
    sizes: ["standard"],
    scene: {
      src: "/scene/desks/teak-drawer-desk.svg",
      x: 270,
      y: 382,
      width: 660,
      height: 330,
      surface: { y: 399, slots: { left: 362, center: 600, right: 830, edgeRight: 836 } },
      floor: { y: 690, spots: { under: 426, beside: 944, leftEnd: 272, rightEnd: 928 } },
    },
  },
];

/**
 * Desk lengths. Each desk has a drawing per size (gen_desk_sizes.py lengthens the
 * original without stretching legs); everything placed on or around the desk
 * moves out with its ends.
 */
export const DESK_SIZES = [
  { id: "standard", label: "Standard", extra: 0 },
  { id: "xl", label: "XL", extra: 80 },
  { id: "xxl", label: "XXL", extra: 160 },
] as const;
export type DeskSizeId = (typeof DESK_SIZES)[number]["id"];
export const getDeskSize = (id: string | undefined) => DESK_SIZES.find((s) => s.id === id) ?? DESK_SIZES[0];

/** Sizes a given desk is actually made in. */
export const deskSizes = (desk: Desk) => DESK_SIZES.filter((s) => desk.sizes.includes(s.id));

/**
 * The size this desk gets for a wished-for size: that size if the desk is made
 * in it, otherwise the longest one that is not longer (XXL → XL on the oak desk).
 */
export function fitDeskSize(desk: Desk, wanted: string | undefined) {
  const want = getDeskSize(wanted);
  const own = deskSizes(desk);
  return own.filter((s) => s.extra <= want.extra).at(-1) ?? own[0];
}

/** Tabletop length in cm (scene units are ~4 per cm; asset boxes carry an 80-unit shadow margin). */
export const deskLengthCm = (desk: Desk) => Math.round((desk.scene.width - 80) / 4 / 5) * 5;

/** The desk in a given length: wider drawing, slots and floor spots moved out with its ends. */
export function sizedDesk(desk: Desk, sizeId: string | undefined): Desk {
  const size = fitDeskSize(desk, sizeId);
  if (size.extra === 0) return desk;
  const h = size.extra / 2;
  const { scene } = desk;
  return {
    ...desk,
    scene: {
      ...scene,
      src: scene.src.replace(/\.svg$/, `-${size.id}.svg`),
      x: scene.x - h,
      width: scene.width + size.extra,
      surface: {
        y: scene.surface.y,
        slots: {
          left: scene.surface.slots.left - h,
          center: scene.surface.slots.center,
          right: scene.surface.slots.right + h,
          edgeRight: scene.surface.slots.edgeRight + h,
        },
      },
      floor: {
        y: scene.floor.y,
        spots: {
          under: scene.floor.spots.under - h,
          beside: scene.floor.spots.beside + h,
          leftEnd: scene.floor.spots.leftEnd - h,
          rightEnd: scene.floor.spots.rightEnd + h,
        },
      },
    },
  };
}

export const CHAIRS: readonly Chair[] = [
  {
    id: "cloud-boucle-chair",
    category: "chair",
    name: "Cloud Bouclé Chair",
    detail: "Soft cream bouclé, oak legs",
    thumbnail: "/scene/chairs/boucle-chair.svg",
    scene: { src: "/scene/chairs/boucle-chair.svg", x: 600, y: 322, width: 340, height: 472 },
  },
  {
    id: "graphite-ergo-chair",
    category: "chair",
    name: "Graphite Ergo Chair",
    detail: "Mesh back, lumbar support",
    thumbnail: "/scene/chairs/ergo-chair.svg",
    scene: { src: "/scene/chairs/ergo-chair.svg", x: 590, y: 273, width: 360, height: 516 },
  },
  {
    id: "canggu-rattan-chair",
    category: "chair",
    name: "Canggu Rattan Chair",
    detail: "Teak frame, woven cane back",
    thumbnail: "/scene/chairs/rattan-chair.svg",
    scene: { src: "/scene/chairs/rattan-chair.svg", x: 612, y: 318, width: 316, height: 476 },
  },
];

/* Shared drawings, reused by several options. Every screen has a stand-less twin for arms. */
const ARM = "monitor-arm";
/** How far screens step left when a PC stands on the desk's right edge (two / three screens). */
const PC_ROOM = { slot: "edgeRight" as const, dx: -48 };
const PC_ROOM_3 = { slot: "edgeRight" as const, dx: -64 };
const screen = (file: string, width: number, height: number, x: number, y: number) => ({
  src: `/scene/accessories/${file}.svg`,
  srcWhen: { accessory: ARM, src: `/scene/accessories/${file}-arm.svg` },
  glow: `/scene/accessories/${file}-glow.svg`,
  width,
  height,
  anchor: { x, y },
  mount: { x, y: 20 },
});
const MONITOR_27 = screen("monitor", 330, 259, 165, 239);
const MONITOR_24 = screen("monitor-24", 276, 239, 138, 219);
// Side screens are turned towards the user: a little narrower, thin case edge on the outer side.
// Each shows its own part of a shared panorama, so they are separate drawings, not mirrors.
const MONITOR_24_LEFT = screen("monitor-24-left", 263, 239, 133, 219);
const MONITOR_24_RIGHT = screen("monitor-24-right", 263, 239, 130, 219);
const PC_TOWER = {
  id: "tower",
  src: "/scene/accessories/pc-tower.svg",
  glow: "/scene/accessories/pc-tower-glow.svg",
  width: 170,
  height: 236,
  anchor: { x: 90, y: 212 },
};

const SPEAKER = { src: "/scene/accessories/speaker.svg", width: 110, height: 134, anchor: { x: 51, y: 120 } };

/*
 * Monitor arms: options are every mount × layout combination.
 * Screens sit at dx 0 (one), ±104 (two) or 0 / ±212 (three) from the desk centre.
 * Each layout says, per screen count, which arms stand where and how many screens each holds.
 */
const ARM_MOUNTS = [
  { id: "clamp", label: "Clamp", drawing: "clamp", name: "desk clamp", hint: "Clamps to the back edge", fits: { mount: "clamp", maxPerArm: 2 } },
  { id: "grommet", label: "Grommet", drawing: "grommet", name: "grommet pole", hint: "Through a cable hole, heavy duty", fits: { mount: "grommet", maxPerArm: 3 } },
  { id: "stand", label: "Stand", drawing: "freestanding", name: "weighted base", hint: "Free-standing, any desk", fits: { maxPerArm: 2 } },
] as const;

type ArmPlan = Partial<Record<1 | 2 | 3, readonly (readonly [holds: number, dx: number])[]>>;
const ARM_LAYOUTS: readonly { id: string; label: string; hint: string; name: string; plan: ArmPlan }[] = [
  { id: "all", label: "All", hint: "One arm for every screen", name: "", plan: { 1: [[1, 0]], 2: [[2, 0]], 3: [[3, 0]] } },
  { id: "each", label: "Each", hint: "A separate arm per screen", name: "one per screen", plan: { 2: [[1, -104], [1, 104]], 3: [[1, -212], [1, 0], [1, 212]] } },
  { id: "pair-left", label: "2 + 1", hint: "Dual arm on the left, single on the right", name: "dual left + single right", plan: { 3: [[2, -106], [1, 212]] } },
  { id: "pair-right", label: "1 + 2", hint: "Single on the left, dual arm on the right", name: "single left + dual right", plan: { 3: [[1, -212], [2, 106]] } },
];

const armOptions = (): AccessoryOption[] =>
  ARM_MOUNTS.flatMap((mount) =>
    ARM_LAYOUTS.map((layout) => ({
      id: `${mount.id}-${layout.id}`,
      label: `${mount.label} · ${layout.label}`,
      fullName: `Monitor Arm, ${mount.name}${layout.name ? `, ${layout.name}` : ""}`,
      countable: layout.id === "each",
      fits: mount.fits,
      facets: { mount: mount.id, arms: layout.id },
      layers: (Object.entries(layout.plan) as [string, readonly (readonly [number, number])[]][]).flatMap(([screens, arms]) =>
        arms.map(([holds, dx]) => ({
          // Keyed by position: switching layout or mount morphs the arm in place.
          id: `arm_${dx}`,
          src: `/scene/accessories/arm-${mount.drawing}-${holds}.svg`,
          width: 500,
          height: 240,
          anchor: { x: 250, y: 220 },
          // Arms for two screens follow the pair when it steps aside for a PC.
          place: {
            on: "surface" as const,
            slot: "center" as const,
            dx,
            ...(Number(screens) === 2 ? { yieldTo: PC_ROOM } : Number(screens) === 3 ? { yieldTo: PC_ROOM_3 } : {}),
          },
          z: 0,
          screens: Number(screens),
          holds,
        })),
      ),
    })),
  );

/** A light bar clipped on one of the monitor layers ("main", "left", "center", "right"). */
const lightBarOn = (screen: string): AccessoryLayer => ({
  id: `bar-${screen}`,
  src: "/scene/accessories/monitor-light-bar.svg",
  glow: "/scene/accessories/monitor-light-bar-glow.svg",
  width: 260,
  height: 110,
  anchor: { x: 130, y: 29 },
  place: { on: "mount", target: { accessory: "monitors", layer: screen } },
  z: 3,
});

/** Colours of the RGB lights: id, label, swatch. */
const LIGHT_COLOURS = [
  ["warm", "Warm", "#FFC77A"],
  ["teal", "Teal", "#3FD6CC"],
  ["violet", "Violet", "#A487FF"],
  ["coral", "Coral", "#FF7F6E"],
  ["lime", "Lime", "#A8E36C"],
] as const;

export const ACCESSORIES: readonly Accessory[] = [
  {
    id: "monitors",
    group: "Screens",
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
        screens: 1,
        layers: [{ id: "main", ...MONITOR_27, place: { on: "surface", slot: "center" }, z: 1 }],
      },
      {
        id: "dual",
        label: "2",
        fullName: "2 × 24-inch 4K Monitors",
        screens: 2,
        layers: [
          // A PC standing on the desk (edgeRight) makes the pair step left, so neither is covered.
          { id: "left", ...MONITOR_24_LEFT, place: { on: "surface", slot: "center", dx: -104, yieldTo: PC_ROOM }, z: 1 },
          { id: "right", ...MONITOR_24_RIGHT, place: { on: "surface", slot: "center", dx: 104, yieldTo: PC_ROOM }, z: 1 },
        ],
      },
      {
        id: "triple",
        label: "3",
        fullName: "3 × 24-inch 4K Monitors",
        screens: 3,
        layers: [
          // On a desk long enough for a PC beside them, the three screens step left to make room.
          { id: "left", ...MONITOR_24_LEFT, place: { on: "surface", slot: "center", dx: -212, yieldTo: PC_ROOM_3 }, z: 1 },
          { id: "center", ...MONITOR_24, place: { on: "surface", slot: "center", yieldTo: PC_ROOM_3 }, z: 2 },
          { id: "right", ...MONITOR_24_RIGHT, place: { on: "surface", slot: "center", dx: 212, yieldTo: PC_ROOM_3 }, z: 1 },
        ],
      },
    ],
  },
  {
    id: "monitor-light-bar",
    group: "Screens",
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
    id: ARM,
    group: "Screens",
    category: "accessory",
    name: "Monitor Arm",
    detail: "Lifts screens off the desk",
    thumbnail: "/scene/accessories/arm-clamp-1.svg",
    requires: "monitors",
    facets: [
      { id: "mount", label: "Mount", values: ARM_MOUNTS.map(({ id, label, hint }) => ({ id, label, hint })) },
      { id: "arms", label: "Arms", values: ARM_LAYOUTS.map(({ id, label, hint }) => ({ id, label, hint })) },
    ],
    options: armOptions() as [AccessoryOption, ...AccessoryOption[]],
  },
  {
    id: "keyboard",
    category: "accessory",
    group: "Input",
    name: "Wireless Keyboard",
    detail: "Low-profile, quiet keys",
    thumbnail: "/scene/accessories/keyboard-full.svg",
    optionsLabel: "Layout",
    options: [
      {
        id: "full",
        label: "Full-size",
        fullName: "Wireless Keyboard, full-size",
        layers: [
          {
            id: "keyboard",
            src: "/scene/accessories/keyboard-full.svg",
            width: 260,
            height: 44,
            anchor: { x: 130, y: 30 },
            place: { on: "surface", slot: "center", dx: -100, dy: 5 },
            z: 6,
          },
        ],
      },
      {
        id: "compact",
        label: "Compact",
        fullName: "Wireless Keyboard, compact",
        layers: [
          {
            id: "keyboard",
            src: "/scene/accessories/keyboard-compact.svg",
            width: 212,
            height: 44,
            anchor: { x: 106, y: 30 },
            place: { on: "surface", slot: "center", dx: -100, dy: 5 },
            z: 6,
          },
        ],
      },
    ],
  },
  {
    id: "mouse",
    category: "accessory",
    group: "Input",
    name: "Mouse or Trackpad",
    detail: "Wireless, rechargeable",
    thumbnail: "/scene/accessories/mouse.svg",
    optionsLabel: "Type",
    options: [
      {
        id: "mouse",
        label: "Mouse",
        fullName: "Wireless Mouse",
        layers: [
          {
            id: "pointer",
            src: "/scene/accessories/mouse.svg",
            width: 70,
            height: 43,
            anchor: { x: 35, y: 29 },
            place: { on: "surface", slot: "center", dx: 36, dy: 5 },
            z: 6,
          },
        ],
      },
      {
        id: "trackpad",
        label: "Trackpad",
        fullName: "Wireless Trackpad",
        layers: [
          {
            id: "pointer",
            src: "/scene/accessories/trackpad.svg",
            width: 114,
            height: 38,
            anchor: { x: 57, y: 24 },
            place: { on: "surface", slot: "center", dx: 48, dy: 5 },
            z: 6,
          },
        ],
      },
    ],
  },
  {
    id: "speakers",
    category: "accessory",
    group: "Audio",
    name: "Desk Speakers",
    detail: "Bookshelf pair or a soundbar",
    thumbnail: "/scene/accessories/speaker.svg",
    optionsLabel: "Style",
    options: [
      {
        id: "pair",
        label: "Pair",
        fullName: "Bookshelf Speakers, pair",
        layers: [
          { id: "speaker-left", ...SPEAKER, place: { on: "surface", slot: "center", dx: -200, dy: 1 }, z: 3 },
          { id: "speaker-right", ...SPEAKER, flip: true, place: { on: "surface", slot: "center", dx: 200, dy: 1 }, z: 3 },
        ],
      },
      {
        id: "soundbar",
        label: "Soundbar",
        fullName: "Soundbar",
        layers: [
          {
            id: "soundbar",
            src: "/scene/accessories/soundbar.svg",
            width: 280,
            height: 54,
            anchor: { x: 140, y: 40 },
            place: { on: "surface", slot: "center", dy: 2 },
            z: 5,
          },
        ],
      },
    ],
  },
  {
    id: "pc-tower",
    group: "Computer",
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
        // Three screens (~158 cm) plus a tower (~28 cm) need a desk of 185 cm or more.
        fits: { deskForScreens: { screens: 3, minCm: 185 } },
        layers: [{ ...PC_TOWER, place: { on: "surface", slot: "edgeRight" }, z: 2 }],
      },
    ],
  },
  {
    id: "brass-desk-lamp",
    group: "Extras",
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
            glow: "/scene/accessories/desk-lamp-glow.svg",
            width: 340,
            height: 260,
            anchor: { x: 70, y: 236 },
            // One natural pose for every setup; with two or three screens it simply
            // stands in front of the left one, as it would on a real desk.
            place: { on: "surface", slot: "left" },
            z: 4,
          },
        ],
      },
    ],
  },
  {
    id: "orb-lamp",
    group: "Extras",
    category: "accessory",
    name: "RGB Orb Lamp",
    detail: "Frosted glass, pick a colour",
    thumbnail: "/scene/accessories/orb-lamp-thumb.svg",
    optionsLabel: "Colour",
    options: LIGHT_COLOURS.map(([id, label, swatch]) => ({
      id,
      label,
      swatch,
      fullName: `RGB Orb Lamp, ${label.toLowerCase()}`,
      layers: [
        {
          id: "orb",
          src: `/scene/accessories/orb-lamp-${id}.svg`,
          glow: `/scene/accessories/orb-lamp-${id}-glow.svg`,
          width: 280,
          height: 250,
          anchor: { x: 140, y: 208 },
          // Back-left corner; steps in towards the middle when the desk lamp stands there.
          place: { on: "surface", slot: "left", dy: -2, yieldTo: { slot: "left", dx: 150 } },
          z: 3,
        },
      ],
    })) as unknown as readonly [AccessoryOption, ...AccessoryOption[]],
  },
  {
    id: "floor-light",
    group: "Extras",
    category: "accessory",
    name: "RGB Floor Light",
    detail: "Slim light tube, left or right",
    thumbnail: "/scene/accessories/floor-light-thumb.svg",
    facetPicker: "chips",
    facets: [
      {
        id: "side",
        label: "Side",
        values: [
          { id: "left", label: "Left", hint: "Left of the desk" },
          { id: "right", label: "Right", hint: "Right of the desk" },
        ],
      },
      { id: "colour", label: "Colour", values: LIGHT_COLOURS.map(([id, label, swatch]) => ({ id, label, hint: label, swatch })) },
    ],
    options: (["left", "right"] as const).flatMap((side) =>
      LIGHT_COLOURS.map(([colour, label]) => ({
        id: `${side}-${colour}`,
        label: `${side === "left" ? "Left" : "Right"} · ${label}`,
        fullName: `RGB Floor Light, ${label.toLowerCase()}, ${side} of the desk`,
        facets: { side, colour },
        layers: [
          {
            id: "floor-light",
            src: `/scene/accessories/floor-light-${colour}.svg`,
            glow: `/scene/accessories/floor-light-${colour}-glow.svg`,
            width: 300,
            height: 580,
            anchor: { x: 150, y: 540 },
            place:
              side === "left"
                ? { on: "floor" as const, spot: "leftEnd" as const }
                : // Behind a PC standing beside the desk: base hidden, tube rising above it.
                  { on: "floor" as const, spot: "rightEnd" as const, yieldTo: { spot: "beside" as const, dx: 24, dy: -14 } },
            // Drawn under other floor items so a PC in front covers it.
            z: -1,
          },
        ],
      })),
    ) as unknown as readonly [AccessoryOption, ...AccessoryOption[]],
  },
  {
    id: "pothos-plant",
    group: "Extras",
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
    SCENE.roomNight,
    SCENE.roomNightGlow,
    ...DESKS.flatMap((d) => deskSizes(d).map((size) => sizedDesk(d, size.id).scene.src)),
    ...CHAIRS.map((c) => c.scene.src),
    ...ACCESSORIES.flatMap((a) =>
      a.options.flatMap((o) =>
        o.layers.flatMap((l) => [l.src, ...(l.srcWhen ? [l.srcWhen.src] : []), ...(l.glow ? [l.glow] : [])]),
      ),
    ),
  ]),
];
