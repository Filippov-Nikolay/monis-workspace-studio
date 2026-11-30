import { useCallback, useState } from "react";

/**
 * Keeps items that just left a list rendered until their exit animation ends.
 *
 * `single` is for one-of-a-kind slots (desk, chair): only the most recently
 * replaced item is kept, so fast clicking never builds a queue of stale fades.
 */
export function usePresence<T extends { id: string }>(
  items: readonly T[],
  { single = false }: { single?: boolean } = {},
) {
  const [prevItems, setPrevItems] = useState(items);
  const [exiting, setExiting] = useState<readonly T[]>([]);

  // Derive exiting items while rendering (React's "adjust state on prop change"
  // pattern) so the leaving item never disappears for a frame.
  if (items !== prevItems) {
    const current = new Set(items.map((i) => i.id));
    const removed = prevItems.filter((i) => !current.has(i.id));
    setExiting((prev) => {
      const kept = single
        ? []
        : prev.filter((i) => !current.has(i.id) && !removed.some((r) => r.id === i.id));
      return [...kept, ...removed];
    });
    setPrevItems(items);
  }

  const finishExit = useCallback(
    (id: string) => setExiting((prev) => prev.filter((i) => i.id !== id)),
    [],
  );

  return { exiting, finishExit };
}
