// React 19 runs the returned cleanup when a grid leaves the page.
export default function animateLayout(grid) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let previous = new Map();
  const movements = new WeakMap();

  function measure() {
    const positions = new Map();
    const bounds = grid.getBoundingClientRect();
    for (const item of grid.children) {
      positions.set(item, {
        x: item.offsetLeft,
        y: item.offsetTop,
        width: item.offsetWidth,
        height: item.offsetHeight,
      });
    }
    const first = positions.values().next().value;
    const columns = [...positions.values()].filter(({ y }) => y === first.y).length;
    const reordered = [...positions.keys()].some((item, index) => previous.get(item)?.index !== index);
    let index = 0;
    for (const [item, box] of positions) {
      box.index = index++;
      box.columns = columns;
      const old = previous.get(item);
      if (!old || reduced.matches || !box.width || !box.height) continue;
      if (old.columns === columns && !reordered) continue;
      const top = bounds.top + box.y;
      if (top > window.innerHeight + 80 || top + box.height < -80) continue;

      // Keep long lists from flying through the viewport after sorting.
      const dx = old.x - box.x;
      const dy = old.y - box.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 2 && old.width === box.width) continue;
      const fraction = Math.min(1, 340 / Math.max(distance, 1));
      const zoom = Math.max(.82, Math.min(1, old.width / box.width));
      const running = movements.get(item);
      const offset = running?.playState === "running" ? getComputedStyle(item).translate.split(" ") : [];
      const startX = dx * fraction + (parseFloat(offset[0]) || 0);
      const startY = dy * fraction + (parseFloat(offset[1]) || 0);
      running?.cancel();
      movements.set(item, item.animate([
        { translate: `${startX}px ${startY}px`, scale: zoom, opacity: .6 },
        { translate: "0px 0px", scale: 1, opacity: 1 },
      ], { duration: 340, easing: "cubic-bezier(.22, .75, .25, 1)" }));
    }
    previous = positions;
  }

  const resize = new ResizeObserver(measure);
  const changes = new MutationObserver(measure);
  // Only track nearby groups in the certificate archive.
  const visibility = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      resize.observe(grid);
      changes.observe(grid, { childList: true });
    } else {
      resize.disconnect();
      changes.disconnect();
      previous.clear();
    }
  }, { rootMargin: "120px" });
  visibility.observe(grid);
  return () => {
    visibility.disconnect();
    resize.disconnect();
    changes.disconnect();
  };
}
