import { WorkspaceStudio } from "@/components/WorkspaceStudio";

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex h-12 w-full max-w-[1600px] shrink-0 items-center justify-between px-4 lg:h-16 lg:px-6">
        <h1 className="flex items-center gap-2.5 text-[15px] font-semibold tracking-tight lg:text-base">
          <span
            aria-hidden="true"
            className="flex size-7 items-center justify-center rounded-lg bg-green text-[13px] font-bold text-white"
          >
            m
          </span>
          <span>
            Monis <span className="font-display font-normal italic">Workspace Studio</span>
          </span>
        </h1>
        <p className="hidden text-sm text-ink-muted sm:block">Office equipment rental · Bali</p>
      </header>
      <WorkspaceStudio />
    </div>
  );
}
