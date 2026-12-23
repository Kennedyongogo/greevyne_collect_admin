import { useEffect, useRef } from "react";

export const LIVE_REFRESH_MS = 30 * 1000;

/**
 * Calls `refresh({ silent: true })` every `intervalMs` while the browser tab is visible,
 * and once straight away when the tab becomes visible again.
 */
export default function useLiveRefresh(refresh, intervalMs = LIVE_REFRESH_MS) {
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;

  useEffect(() => {
    let timer = null;
    let running = false;

    const tick = async () => {
      if (running || document.visibilityState !== "visible") return;
      running = true;
      try {
        await refreshRef.current({ silent: true });
      } finally {
        running = false;
      }
    };
    const start = () => {
      clearInterval(timer);
      timer = setInterval(tick, intervalMs);
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        tick();
        start();
      } else {
        clearInterval(timer);
      }
    };

    start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [intervalMs]);
}
