"use client";

import { useEffect, useState } from "react";
import "./StudioPreloader.css";

/** Wait for the restored room's images, not the entire accessory catalog. */
export function StudioPreloader({ ready }: { ready: boolean }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    if (!ready) return;

    let cancelled = false;
    const reveal = () => {
      if (!cancelled) {
        delete document.documentElement.dataset.loading;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setVisible(false);
      }
    };
    // Broken or stalled images must never prevent access to the builder.
    const timeout = window.setTimeout(reveal, 5000);
    const images = Array.from(document.querySelectorAll<HTMLImageElement>('.scene-stage[data-variant="stage"] img'));
    void Promise.allSettled(images.map((image) => image.decode())).then(() => {
      window.clearTimeout(timeout);
      reveal();
    });

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [ready]);

  if (!visible) return null;

  return (
    <div
      className="studio-loader-overlay"
      data-preloader
      role="status"
      aria-live="polite"
      aria-label="Preparing your workspace"
      onTransitionEnd={(event) => {
        if (event.target === event.currentTarget && event.propertyName === "opacity" && !document.documentElement.hasAttribute("data-loading")) {
          setVisible(false);
        }
      }}
    >
      <div className="flex flex-col items-center px-6 text-center">
        <svg viewBox="0 0 160 120" fill="none" className="mb-7 h-28 w-40 text-accent" aria-hidden="true">
          <path d="M20 105H140" stroke="currentColor" strokeOpacity=".15" strokeWidth="2" strokeLinecap="round" />
          <g className="studio-loader-desk" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M28 71H132M36 72V102M124 72V102" />
          </g>
          <g className="studio-loader-monitor" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="53" y="28" width="54" height="32" rx="4" />
            <path d="M80 60V70M69 70H91" />
            <path d="M61 36H99" strokeOpacity=".2" />
          </g>
          <g className="studio-loader-plant" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M119 60H133L131 70H121L119 60ZM126 59V46M126 54C117 54 116 48 116 46C123 46 126 49 126 54ZM126 51C126 44 131 41 136 41C136 48 132 51 126 51Z" />
          </g>
        </svg>
        <p className="font-display text-3xl text-ink">Make room for focus.</p>
        <p className="mt-3 text-sm text-ink-muted">Preparing your workspace</p>
        <div className={`studio-loader-track mt-7 h-0.5 w-28 overflow-hidden rounded-full bg-line`} aria-hidden="true">
          <span className="block h-full w-1/2 rounded-full bg-accent" />
        </div>
        <span className="mt-10 text-[10px] font-semibold uppercase tracking-[0.24em] text-ink-muted">Monis Workspace Studio</span>
      </div>
    </div>
  );
}
