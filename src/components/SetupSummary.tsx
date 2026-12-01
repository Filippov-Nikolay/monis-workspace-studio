"use client";

/* eslint-disable @next/next/no-img-element -- local vector thumbnails */
import { useEffect, useRef } from "react";
import { deskLengthCm, type Product } from "@/lib/catalog";
import type { ResolvedWorkspace } from "@/lib/workspace-config";
import { WorkspacePreview } from "./WorkspacePreview";
import { ArrowLeftIcon } from "./icons";

interface SetupSummaryProps {
  open: boolean;
  workspace: ResolvedWorkspace;
  /** Show the room the way the user last saw it (day or night). */
  night?: boolean;
  onEdit: () => void;
}

function Row({ label, product, name }: { label: string; product: Product; name?: string }) {
  return (
    <li className="flex items-center gap-3 py-2 sm:py-2.5">
      <span className="flex size-11 shrink-0 sm:size-14 items-center justify-center rounded-xl bg-tile">
        <img src={product.thumbnail} alt="" className="h-[78%] w-[78%] object-contain" />
      </span>
      <span className="min-w-0">
        <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
          {label}
        </span>
        <span className="block font-semibold text-ink">{name ?? product.name}</span>
      </span>
    </li>
  );
}

/** Recap of the configuration. Uses the very same WorkspacePreview as the builder. */
export function SetupSummary({ open, workspace, night = false, onEdit }: SetupSummaryProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // Focus the main action without scrolling the recap away from its heading.
      dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus({ preventScroll: true });
      dialog.scrollTop = 0;
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const { desk, chair, accessories } = workspace;
  const count = (desk ? 1 : 0) + (chair ? 1 : 0) + accessories.length;

  return (
    <dialog
      ref={ref}
      aria-labelledby="summary-title"
      onClose={onEdit}
      onClick={(e) => {
        if (e.target === e.currentTarget) onEdit();
      }}
      className="summary-dialog m-0 max-h-none w-full max-w-none bg-canvas p-0 text-ink backdrop:bg-ink/40 backdrop:backdrop-blur-[2px] max-sm:h-dvh sm:m-auto sm:max-h-[calc(100dvh-3rem)] sm:max-w-4xl sm:rounded-3xl sm:shadow-2xl"
    >
      {open && (
        <div className="flex flex-col gap-4 p-4 max-sm:min-h-full sm:gap-5 sm:p-7">
          <header className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
                Summary
              </p>
              <h2 id="summary-title" className="font-display mt-1 text-[28px] leading-tight sm:text-4xl">
                Your workspace
              </h2>
            </div>
            <p className="pb-1 text-sm text-ink-muted">{count} {count === 1 ? "item" : "items"}</p>
          </header>

          <div className="grid gap-5 md:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] md:items-start">
            <WorkspacePreview
              workspace={workspace}
              variant="summary"
              night={night}
              className="aspect-[4/3] w-full rounded-2xl ring-1 ring-line sm:aspect-[3/2]"
            />

            <div>
              <ul className="divide-y divide-line">
                {desk && (
                  <Row
                    label="Desk"
                    product={desk}
                    name={`${desk.name}, ${workspace.deskSize.label === "Standard" ? "" : `${workspace.deskSize.label} `}${deskLengthCm(desk)} cm`}
                  />
                )}
                {chair && <Row label="Chair" product={chair} />}
                {accessories.map(({ item, name }) => (
                  <Row key={item.id} label="Accessory" product={item} name={name} />
                ))}
              </ul>
              {accessories.length === 0 && (
                <p className="py-2.5 text-sm text-ink-muted">No accessories added.</p>
              )}
            </div>
          </div>

          <footer className="sticky bottom-0 -mx-4 mt-auto flex flex-col-reverse gap-2 border-t border-line bg-canvas px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:static sm:mx-0 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:p-0 sm:pt-4">
            <p className="text-center text-xs text-ink-muted sm:text-left sm:text-sm">Your rental includes the items listed above.</p>
            <button
              type="button"
              data-autofocus
              onClick={onEdit}
              className="inline-flex h-12 touch-manipulation items-center justify-center gap-2 rounded-full bg-accent px-6 font-semibold text-white transition-colors hover:bg-accent-strong"
            >
              <ArrowLeftIcon className="size-4" />
              Edit setup
            </button>
          </footer>
        </div>
      )}
    </dialog>
  );
}
