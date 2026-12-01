"use client";

/* eslint-disable @next/next/no-img-element -- local vector layers, no optimisation needed */
import { useMemo, type CSSProperties, type ReactNode } from "react";
import { preload } from "react-dom";
import { ALL_SCENE_ASSETS, SCENE } from "@/lib/catalog";
import { LAYER_ORDER, buildScene, type SceneLayer } from "@/lib/scene";
import type { ResolvedWorkspace } from "@/lib/workspace-config";
import { usePresence } from "@/lib/use-presence";

interface WorkspacePreviewProps {
  workspace: ResolvedWorkspace;
  /** `stage` is the large editable view, `summary` the compact recap. Same room either way. */
  variant?: "stage" | "summary";
  className?: string;
  /** Night view: the room darkens, light sources (lamp, screens, light bar, PC) glow. */
  night?: boolean;
  /** Optional overlay (labels etc.) drawn above the room. */
  children?: ReactNode;
}

const { world } = SCENE;

/** Position of a layer in scene units, as percentages of the world (the full room drawing). */
function layerStyle(l: SceneLayer): CSSProperties {
  return {
    left: `${((l.x - world.x) / world.width) * 100}%`,
    top: `${((l.y - world.y) / world.height) * 100}%`,
    width: `${(l.width / world.width) * 100}%`,
    height: `${(l.height / world.height) * 100}%`,
    zIndex: l.z,
  };
}

/**
 * Framing: scale so the framing box fits the stage (contain), centre it, and let
 * the larger room drawing fill whatever is left (cover). Pure CSS via container
 * units; `.scene-world` in globals.css picks the wide or compact set by width.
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
  layer,
  exiting,
  night,
  onExited,
}: {
  layer: SceneLayer;
  exiting: boolean;
  night: boolean;
  onExited: () => void;
}) {
  return (
    <div
      className={`absolute ${exiting ? "layer-out" : "layer-in"} ${layer.moves ? "layer-move" : ""}`}
      style={layerStyle(layer)}
      onAnimationEnd={exiting ? onExited : undefined}
    >
      <img
        src={layer.src}
        alt=""
        draggable={false}
        className={`night-dim h-full w-full select-none ${layer.rim ? "night-rim" : ""} ${layer.flip ? "-scale-x-100" : ""}`}
      />
      {/* Its own light: sits right on top of the item, so whatever stands in front
          of it (the chair) still covers it. Kept mounted so it can fade. */}
      {layer.glow && (
        <img
          src={layer.glow}
          alt=""
          draggable={false}
          className={`night-glow pointer-events-none absolute inset-0 h-full w-full select-none ${
            layer.flip ? "-scale-x-100" : ""
          } ${night ? "opacity-100" : "opacity-0"}`}
        />
      )}
    </div>
  );
}

export function describeWorkspace({ desk, chair, accessories }: ResolvedWorkspace) {
  const items = [desk?.name, chair?.name, ...accessories.map((a) => a.name)].filter(Boolean);
  return items.length ? `Workspace with ${items.join(", ")}.` : "An empty room, nothing selected yet.";
}

/**
 * Renders a configuration as one room.
 *
 * Layers are always emitted in the fixed LAYER_ORDER (current and leaving
 * items interleaved). Reordering keyed DOM nodes would replay their entrance
 * animation, which is what made other accessories blink.
 */
export function WorkspacePreview({
  workspace,
  variant = "stage",
  className = "",
  night = false,
  children,
}: WorkspacePreviewProps) {
  ALL_SCENE_ASSETS.forEach((src) => preload(src, { as: "image", fetchPriority: "low" }));

  const scene = useMemo(() => buildScene(workspace), [workspace]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- a desk/chair layer only depends on which desk/chair
  const desks = useMemo(() => (scene.desk ? [scene.desk] : []), [workspace.desk]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const chairs = useMemo(() => (scene.chair ? [scene.chair] : []), [workspace.chair]);
  const deskPresence = usePresence(desks, { single: true });
  const chairPresence = usePresence(chairs, { single: true });
  const accessoryPresence = usePresence(scene.accessories);

  const current = new Map([...desks, ...scene.accessories, ...chairs].map((l) => [l.id, l]));
  const leaving = new Map(
    [...deskPresence.exiting, ...accessoryPresence.exiting, ...chairPresence.exiting].map((l) => [l.id, l]),
  );
  const finishExit = (id: string) => {
    deskPresence.finishExit(id);
    accessoryPresence.finishExit(id);
    chairPresence.finishExit(id);
  };

  return (
    <div
      role="img"
      aria-label={describeWorkspace(workspace)}
      data-variant={variant}
      data-night={night || undefined}
      className={`scene-stage relative isolate overflow-hidden bg-[#EFE6D9] ${className}`}
    >
      <div className="scene-world absolute" style={FRAMING_VARS}>
        <img src={SCENE.room} alt="" draggable={false} className="night-dim absolute inset-0 h-full w-full select-none" />
        {/* Night room crossfades in over the day room; its moon and moonlight stay bright. */}
        <img
          src={SCENE.roomNight}
          alt=""
          draggable={false}
          className={`night-dim night-fade absolute inset-0 h-full w-full select-none ${night ? "opacity-100" : "opacity-0"}`}
        />
        <img
          src={SCENE.roomNightGlow}
          alt=""
          draggable={false}
          className={`night-glow absolute inset-0 h-full w-full select-none ${night ? "opacity-100" : "opacity-0"}`}
        />
        {LAYER_ORDER.map((id) => {
          const layer = current.get(id) ?? leaving.get(id);
          if (!layer) return null;
          const exiting = !current.has(id);
          return (
            <Layer
              key={id}
              layer={exiting ? { ...layer, z: layer.z - 1 } : layer}
              exiting={exiting}
              night={night}
              onExited={() => finishExit(id)}
            />
          );
        })}
      </div>
      {children}
    </div>
  );
}
