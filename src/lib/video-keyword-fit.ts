/** Preserve the existing whole-badge packing rules, skipping oversized badges
 * and fitting one desktop row or two mobile rows in source order. */
export function getVisibleVideoKeywordBadges(widths: readonly number[], width: number, gap: number, maxRows: number): boolean[] {
  let row = 1;
  let used = 0;
  return widths.map(badgeWidth => {
    if (badgeWidth > width) return false;
    const required = badgeWidth + (used ? gap : 0);
    if (used + required > width) {
      if (row === maxRows) return false;
      row++;
      used = 0;
    }
    used += badgeWidth + (used ? gap : 0);
    return true;
  });
}

type FitEntry = { observedWidth?: number };
const registered = new Map<HTMLElement, FitEntry>();
const pending = new Set<HTMLElement>();
let observer: ResizeObserver | null = null;
let mobile: MediaQueryList | null = null;
let frame: number | null = null;
let stopListeners: (() => void) | null = null;

function flushVideoKeywordFits() {
  frame = null;
  const containers = [...pending].filter(container => registered.has(container) && container.isConnected);
  pending.clear();
  // Batch DOM writes, then all geometry reads, then final visibility writes.
  // Avoid forcing a separate layout for each card during hydration.
  const groups = containers.map(container => ({
    container,
    badges: Array.from(container.children) as HTMLElement[],
  }));
  for (const { badges } of groups) for (const badge of badges) if (badge.hidden) badge.hidden = false;
  const maxRows = mobile?.matches ? 2 : 1;
  const measured = groups.map(({ container, badges }) => ({
    container, badges,
    visible: getVisibleVideoKeywordBadges(
      badges.map(badge => badge.getBoundingClientRect().width),
      container.clientWidth,
      Number.parseFloat(getComputedStyle(container).columnGap) || 0,
      maxRows,
    ),
  }));
  for (const { container, badges, visible } of measured) {
    badges.forEach((badge, index) => { badge.hidden = !visible[index]; });
    container.dataset.fitted = "true";
  }
}

function scheduleVideoKeywordFit(container: HTMLElement) {
  if (!registered.has(container)) return;
  pending.add(container);
  if (frame === null) frame = requestAnimationFrame(flushVideoKeywordFits);
}

function scheduleAllVideoKeywordFits() {
  for (const container of registered.keys()) scheduleVideoKeywordFit(container);
}

/** One frame, resize observer, breakpoint listener and font listener shared by
 * mounted video keyword rows. Height-only observer notifications are ignored. */
export function registerVideoKeywordFit(container: HTMLElement): () => void {
  const entry: FitEntry = {};
  registered.set(container, entry);
  if (!stopListeners) {
    mobile = window.matchMedia("(max-width: 760px)");
    mobile.addEventListener("change", scheduleAllVideoKeywordFits);
    observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(entries => {
      for (const resize of entries) {
        const target = resize.target as HTMLElement;
        const previous = registered.get(target);
        if (!previous || previous.observedWidth === resize.contentRect.width) continue;
        previous.observedWidth = resize.contentRect.width;
        scheduleVideoKeywordFit(target);
      }
    }) : null;
    if (!observer) window.addEventListener("resize", scheduleAllVideoKeywordFits);
    const fonts = document.fonts;
    const media = mobile;
    let active = true;
    void fonts?.ready.then(() => { if (active) scheduleAllVideoKeywordFits(); });
    fonts?.addEventListener("loadingdone", scheduleAllVideoKeywordFits);
    stopListeners = () => {
      active = false;
      media.removeEventListener("change", scheduleAllVideoKeywordFits);
      fonts?.removeEventListener("loadingdone", scheduleAllVideoKeywordFits);
      window.removeEventListener("resize", scheduleAllVideoKeywordFits);
      observer?.disconnect();
      observer = null;
      mobile = null;
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      pending.clear();
      stopListeners = null;
    };
  }
  observer?.observe(container);
  scheduleVideoKeywordFit(container);
  return () => {
    if (registered.get(container) !== entry) return;
    observer?.unobserve(container);
    registered.delete(container);
    pending.delete(container);
    if (!registered.size) stopListeners?.();
  };
}
