// components/shared/useOutsideClick.ts
import * as React from "react";

type AnyRef = React.RefObject<HTMLElement | null>;

type Options = {
  enabled?: boolean;

  /**
   * If the event target is inside ANY of these refs,
   * we treat it as "inside" (so we DO NOT fire onOutside).
   */
  ignoreRefs?: AnyRef[];
};

type OutsideHandler = () => void | Promise<void> | Promise<unknown> | unknown;

export function useOutsideClick<T extends HTMLElement>(
  ref: React.RefObject<T | null>,
  onOutside: OutsideHandler,
  opts?: Options
) {
  const enabled = opts?.enabled ?? true;
  const ignoreRefs = opts?.ignoreRefs ?? [];

  // keep latest callback without re-binding the document listener
  const onOutsideRef = React.useRef<OutsideHandler>(onOutside);
  React.useEffect(() => {
    onOutsideRef.current = onOutside;
  }, [onOutside]);

  React.useEffect(() => {
    if (!enabled) return;

    function isInsideAny(el: HTMLElement, target: Node) {
      if (el.contains(target)) return true;
      for (const r of ignoreRefs) {
        const node = r.current;
        if (node && node.contains(target)) return true;
      }
      return false;
    }

    function handler(e: PointerEvent) {
      const el = ref.current;
      if (!el) return;

      const target = e.target as Node | null;
      if (!target) return;

      // if click is outside the element (and outside ignored refs), fire
      if (!isInsideAny(el, target)) {
        // we intentionally ignore any return value (sync or async)
        void onOutsideRef.current();
      }
    }

    // pointerdown is more consistent across mouse/touch/pen
    // capture helps avoid weird ordering issues
    document.addEventListener("pointerdown", handler, { capture: true });

    return () => {
      document.removeEventListener("pointerdown", handler, { capture: true } as any);
    };
  }, [ref, enabled, ignoreRefs]);
}
