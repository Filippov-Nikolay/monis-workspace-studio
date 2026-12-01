import { WorkspaceStudio } from "@/components/WorkspaceStudio";

export default function Home() {
  return (
    <div id="workspace-content" className="flex min-h-dvh flex-col lg:h-dvh lg:min-h-[680px]">
      <header className="mx-auto flex h-12 w-full max-w-[1680px] shrink-0 items-center justify-between px-4 lg:h-16 lg:px-6">
        <h1 className="flex items-baseline gap-2.5">
          <span className="font-display text-[22px] font-semibold leading-none tracking-tight text-accent lg:text-[26px]">
            Monis
          </span>
          <span className="text-[11px] font-semibold uppercase leading-none tracking-[0.18em] text-ink lg:text-xs">
            Workspace Studio
          </span>
        </h1>
        <p className="hidden items-center gap-2 text-sm text-ink-muted sm:flex">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
          Office equipment rental in Bali
        </p>
      </header>
      <WorkspaceStudio />
    </div>
  );
}
