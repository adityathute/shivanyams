// Client-only essential page progress. Tokens are independently cancellable.
const pending = new Map<symbol, { path: string; timer: ReturnType<typeof setTimeout> }>();
const listeners = new Set<() => void>();
let route = "";
const notify = () => listeners.forEach(listener => listener());

export function subscribePortalProgress(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function setPortalProgressRoute(path: string) {
  if (route === path) return;
  route = path;
  for (const [token, entry] of pending) {
    if (entry.path !== "*" && entry.path !== path) {
      clearTimeout(entry.timer);
      pending.delete(token);
    }
  }
  notify();
}

export function clearPortalProgress() {
  for (const entry of pending.values()) clearTimeout(entry.timer);
  pending.clear();
  notify();
}

export function needsListingProgress(path: string, loading: boolean, jobsReady?: boolean, failed = false) {
  const listing = path === "/" || /^\/(?:jobs|schemes|exams|examination|admit-cards|results|guides|videos|tools|search)\/?$/.test(path);
  return listing && !failed && (loading || (path === "/jobs" && jobsReady === false));
}

export function getPortalProgress() {
  return [...pending.values()].some(entry => entry.path === route || entry.path === "*");
}

export function beginPortalProgress(path = typeof window === "undefined" ? "" : window.location.pathname, timeout = 45000) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return () => {};
  const token = Symbol();
  const finish = () => {
    const entry = pending.get(token);
    if (!entry) return;
    clearTimeout(entry.timer);
    pending.delete(token);
    notify();
  };
  pending.set(token, { path, timer: setTimeout(finish, timeout) });
  notify();
  return finish;
}

// A rendered placeholder is owned by the page, not by a request timeout.
// Observe only ShellMain so header actions and background sync cannot hold the bar.
const loadingSelector = '.ticker-skeleton, [aria-busy="true"], .portal-post-skeleton, .related-post-skeleton-list, .update-skeleton-list, .portal-sidebar-skeleton';

export function bindPortalProgress(shell: HTMLElement, setActive: (active: boolean) => void) {
  const main = shell.querySelector(".shivanya-shell-main");
  let frame = 0;
  let busy = false;
  const sync = () => {
    setActive(navigator.onLine !== false &&
      (document.readyState !== "complete" || busy || getPortalProgress()));
  };
  const measure = () => {
    frame = 0;
    const markers = main?.querySelectorAll<HTMLElement>(loadingSelector);
    busy = Boolean(markers && Array.from(markers).some(node =>
      !node.closest('[hidden], [inert]') && node.getClientRects().length > 0 &&
      window.getComputedStyle(node).visibility !== "hidden"
    ));
    sync();
  };
  const schedule = () => {
    if (!frame) frame = window.requestAnimationFrame(measure);
  };
  const observer = new MutationObserver(records => {
    // Avoid scanning the page for unrelated animations and text changes.
    if (busy || records.some(record => {
      if (record.type === "attributes") {
        const target = record.target as Element;
        return target.matches(loadingSelector) || Boolean(target.querySelector(loadingSelector));
      }
      return Array.from(record.addedNodes).some(node =>
        node instanceof Element && (node.matches(loadingSelector) || node.querySelector(loadingSelector))
      );
    })) schedule();
  });
  if (main) observer.observe(main, {
    subtree: true, childList: true, attributes: true,
    attributeFilter: ["aria-busy", "hidden", "inert", "class", "style"],
  });
  // Start immediately. Recheck after the DOM commit before finishing a handoff.
  const unsubscribe = subscribePortalProgress(() => {
    if (getPortalProgress()) sync();
    else schedule();
  });
  window.addEventListener("load", schedule);
  window.addEventListener("resize", schedule);
  window.addEventListener("online", schedule);
  window.addEventListener("offline", sync);
  window.addEventListener("pageshow", schedule);
  measure();
  return () => {
    unsubscribe();
    observer.disconnect();
    window.removeEventListener("resize", schedule);
    window.removeEventListener("online", schedule);
    window.removeEventListener("offline", sync);
    window.removeEventListener("pageshow", schedule);
    window.removeEventListener("load", schedule);
    window.cancelAnimationFrame(frame);
  };
}

// Keep readiness independent from presentation. A new request can take over
// the existing CSS animation even during the final fade.
export function animatePortalProgress(shell: HTMLElement, setVisible: (visible: boolean) => void) {
  let visible = shell.classList.contains("portal-content-progress-active");
  let since = performance.now();
  let startTimer: number | undefined;
  let finishTimer: number | undefined;
  let fadeTimer: number | undefined;
  let paintFrame = 0;
  let travel: Animation | undefined;

  const cancelFinish = () => {
    window.cancelAnimationFrame(paintFrame);
    paintFrame = 0;
    window.clearTimeout(finishTimer);
    window.clearTimeout(fadeTimer);
    finishTimer = fadeTimer = undefined;
    shell.removeAttribute("data-progress-fading");
    if (travel) {
      travel.effect?.updateTiming({ iterations: Infinity, fill: "none" });
      travel.playbackRate = 1;
      travel = undefined;
    }
  };
  const finish = () => {
    const header = shell.querySelector(".shivanya-shell-header");
    travel = header?.getAnimations?.({ subtree: true }).find(animation =>
      "animationName" in animation && animation.animationName === "portal-content-progress"
    );
    const timing = travel?.effect?.getComputedTiming();
    let duration = 150;
    if (travel && timing && typeof timing.duration === "number" && timing.progress != null) {
      // Finish the current pass without wrapping to the left during fade-out.
      const remaining = timing.duration * (1 - timing.progress);
      duration = Math.max(200, Math.min(350, remaining));
      travel.effect?.updateTiming({ iterations: (timing.currentIteration ?? 0) + 1, fill: "forwards" });
      travel.playbackRate = Math.max(remaining / duration, 0.01);
    }
    fadeTimer = window.setTimeout(() => shell.setAttribute("data-progress-fading", ""), duration - 150);
    finishTimer = window.setTimeout(() => {
      finishTimer = fadeTimer = undefined;
      travel = undefined;
      visible = false;
      setVisible(false);
    }, duration);
  };
  const unbind = bindPortalProgress(shell, active => {
    if (active) {
      if (finishTimer !== undefined || !visible) cancelFinish();
      if (!visible && startTimer === undefined) {
        // A cached route can finish in a single frame. Avoid flashing a fresh bar.
        startTimer = window.setTimeout(() => {
          startTimer = undefined;
          since = performance.now();
          visible = true;
          setVisible(true);
        }, 80);
      }
      return;
    }
    window.clearTimeout(startTimer);
    startTimer = undefined;
    if (visible && finishTimer === undefined) {
      // The old route can unmount before the next Suspense boundary commits.
      // Require continuous idle time before accelerating or fading the segment.
      finishTimer = window.setTimeout(() => {
        // Give the destination a paint between frames, even after a long main-thread task.
        paintFrame = window.requestAnimationFrame(() => {
          paintFrame = window.requestAnimationFrame(() => {
            paintFrame = 0;
            finish();
          });
        });
      }, Math.max(160, 400 - (performance.now() - since)));
    }
  });
  return () => {
    unbind();
    window.clearTimeout(startTimer);
    cancelFinish();
  };
}
