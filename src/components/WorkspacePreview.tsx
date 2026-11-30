"use client";

/* eslint-disable @next/next/no-img-element -- local vector layers, no optimisation needed */
import { useMemo, type CSSProperties, type ReactNode } from "react";
import { preload } from "react-dom";
import {
  ACCESSORIES,
  ALL_SCENE_ASSETS,
  CHAIRS,
  DESKS,
  LAYER_Z,
  SCENE,
  placeAccessory,
  type Accessory,
  type SceneBox,
} from "@/lib/catalog";
import type { ResolvedWorkspace } from "@/lib/workspace-config";
import { usePresence } from "@/lib/use-presence";

interface WorkspacePreviewProps {
  workspace: ResolvedWorkspace;
  /** `stage` is the large editable view, `summary` the compact recap. Same room either way. */
  variant?: "stage" | "summary";
  className?: string;
  /** Optional overlay (labels etc.) drawn above the room. */
  children?: ReactNode;
}

const { world } = SCENE;

/** Position of a box in scene units, as percentages of the world (the full room drawing). */
function boxStyle(box: Omit<SceneBox, "src">, z: number): CSSProperties {
  return {
    left: `${((box.x - world.x) / world.width) * 100}%`,
    top: `${((box.y - world.y) / world.height) * 100}%`,
    width: `${(box.width / world.width) * 100}%`,
    height: `${(box.height / world.height) * 100}%`,
    zIndex: z,
  };
}

/**
 * Framing: scale so the framing box fits the stage (contain), centre it, and let
 * the larger room drawing fill whatever is left (cover). Pure CSS via container
 * units, so it follows any stage size with no measuring. `.scene-world` in
 * globals.css picks the wide or compact set by container width.
 */
function framingVars(): CSSProperties {
  const vars: Record<string, string> = {};
  for (const [name, f] of Object.entries(SCENE.framing)) {
    vars[`--s-${name}`] = `min(100cqw / ${f.width}, 100cqh / ${f.height})`;
    vars[`--cx-${name}`] = String(f.x + f.width / 2 - world.x);
    vars[`--cy-${name}`] = String(f.y + f.height / 2 - world.y);
  }
  vars["--world-w"] = String(world.width);
  vars["--world-h"] = String(world.height);
  return vars as CSSProperties;
}
const FRAMING_VARS = framingVars();

function Layer({
  src,
  style,
  exiting,
  moves,
  onExited,
}: {
  src: string;
  style: CSSProperties;
  exiting: boolean;
  /** Accessories glide to the new tabletop height when the desk changes. */
  moves?: boolean;
  onExited: () => void;
}) {
  return (
    <div
      className={`absolute ${exiting ? "layer-out" : "layer-in"} ${moves ? "layer-move" : ""}`}
      style={style}
      onAnimationEnd={exiting ? onExited : undefined}
    >
      <img src={src} alt="" draggable={false} className="h-full w-full select-none" />
    </div>
  );
}

export function describeWorkspace({ desk, chair, accessories }: ResolvedWorkspace) {
  const extras = accessories.map((a) => a.name);
  return `Workspace with the ${desk.name} and the ${chair.name}${
    extras.length ? `, plus ${extras.join(", ")}` : ""
  }.`;
}

/**
 * Renders a configuration as one room.
 *
 * Layers are always emitted in catalog order (current and leaving items
 * interleaved). Reordering keyed DOM nodes would restart their CSS animation,
 * which made the remaining accessories blink when one was removed.
 */
export function WorkspacePreview({
  workspace,
  variant = "stage",
  className = "",
  children,
}: WorkspacePreviewProps) {
  ALL_SCENE_ASSETS.forEach((src) => preload(src, { as: "image", fetchPriority: "low" }));

  const { desk, chair, accessories } = workspace;
  const desks = useMemo(() => [desk], [desk]);
  const chairs = useMemo(() => [chair], [chair]);
  const deskPresence = usePresence(desks, { single: true });
  const chairPresence = usePresence(chairs, { single: true });
  const accessoryPresence = usePresence<Accessory>(accessories);

  const isLeaving = (list: readonly { id: string }[], id: string) => list.some((i) => i.id === id);

  return (
    <div
      role="img"
      aria-label={describeWorkspace(workspace)}
      data-variant={variant}
      className={`scene-stage relative isolate overflow-hidden bg-[#EFE6D9] ${className}`}
    >
      <div className="scene-world absolute" style={FRAMING_VARS}>
        <img
          src={SCENE.room}
          alt=""
          draggable={false}
          className="absolute inset-0 h-full w-full select-none"
        />

        {DESKS.map((d) => {
          const current = d.id === desk.id;
          if (!current && !isLeaving(deskPresence.exiting, d.id)) return null;
          return (
            <Layer
              key={d.id}
              src={d.scene.src}
              style={boxStyle(d.scene, LAYER_Z.desk + (current ? 1 : 0))}
              exiting={!current}
              onExited={() => deskPresence.finishExit(d.id)}
            />
          );
        })}

        {ACCESSORIES.map((a) => {
          const current = accessories.some((x) => x.id === a.id);
          if (!current && !isLeaving(accessoryPresence.exiting, a.id)) return null;
          return (
            <Layer
              key={a.id}
              src={a.scene.src}
              style={boxStyle(placeAccessory(a, desk), LAYER_Z.accessory + a.scene.z)}
              exiting={!current}
              moves
              onExited={() => accessoryPresence.finishExit(a.id)}
            />
          );
        })}

        {CHAIRS.map((c) => {
          const current = c.id === chair.id;
          if (!current && !isLeaving(chairPresence.exiting, c.id)) return null;
          return (
            <Layer
              key={c.id}
              src={c.scene.src}
              style={boxStyle(c.scene, LAYER_Z.chair + (current ? 1 : 0))}
              exiting={!current}
              onExited={() => chairPresence.finishExit(c.id)}
            />
          );
        })}
      </div>
      {children}
    </div>
  );
}
