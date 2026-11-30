"use client";

/* eslint-disable @next/next/no-img-element -- local vector layers, no optimisation needed */
import { useMemo, type CSSProperties } from "react";
import { preload } from "react-dom";
import {
  ALL_SCENE_ASSETS,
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
}

/** Converts a box in scene units to percentages, so the room scales as one picture. */
function boxStyle(box: Omit<SceneBox, "src">, z: number): CSSProperties {
  return {
    left: `${(box.x / SCENE.width) * 100}%`,
    top: `${(box.y / SCENE.height) * 100}%`,
    width: `${(box.width / SCENE.width) * 100}%`,
    height: `${(box.height / SCENE.height) * 100}%`,
    zIndex: z,
  };
}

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

export function WorkspacePreview({ workspace, variant = "stage", className = "" }: WorkspacePreviewProps) {
  ALL_SCENE_ASSETS.forEach((src) => preload(src, { as: "image", fetchPriority: "low" }));

  const { desk, chair, accessories } = workspace;
  const desks = useMemo(() => [desk], [desk]);
  const chairs = useMemo(() => [chair], [chair]);
  const deskPresence = usePresence(desks, { single: true });
  const chairPresence = usePresence(chairs, { single: true });
  const accessoryPresence = usePresence<Accessory>(accessories);

  return (
    <div
      role="img"
      aria-label={describeWorkspace(workspace)}
      data-variant={variant}
      className={`relative isolate aspect-[3/2] w-full overflow-hidden bg-[#EFE7DB] ${className}`}
    >
      <img
        src={SCENE.room}
        alt=""
        draggable={false}
        className="absolute inset-0 h-full w-full select-none"
      />

      {[...deskPresence.exiting.map((d) => ({ d, exiting: true })), { d: desk, exiting: false }].map(
        ({ d, exiting }) => (
          <Layer
            key={d.id}
            src={d.scene.src}
            style={boxStyle(d.scene, LAYER_Z.desk + (exiting ? 0 : 1))}
            exiting={exiting}
            onExited={() => deskPresence.finishExit(d.id)}
          />
        ),
      )}

      {[
        ...accessoryPresence.exiting.map((a) => ({ a, exiting: true })),
        ...accessories.map((a) => ({ a, exiting: false })),
      ].map(({ a, exiting }) => (
        <Layer
          key={a.id}
          src={a.scene.src}
          style={boxStyle(placeAccessory(a, desk), LAYER_Z.accessory + a.scene.z)}
          exiting={exiting}
          moves
          onExited={() => accessoryPresence.finishExit(a.id)}
        />
      ))}

      {[...chairPresence.exiting.map((c) => ({ c, exiting: true })), { c: chair, exiting: false }].map(
        ({ c, exiting }) => (
          <Layer
            key={c.id}
            src={c.scene.src}
            style={boxStyle(c.scene, LAYER_Z.chair + (exiting ? 0 : 1))}
            exiting={exiting}
            onExited={() => chairPresence.finishExit(c.id)}
          />
        ),
      )}
    </div>
  );
}
