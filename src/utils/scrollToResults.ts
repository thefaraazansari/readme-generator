/** Gently bring the results into view after a Generate the person asked for. Not done under reduced motion. */
export function scrollToResults(generated: boolean) {
  if (!generated || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  // Next frame, so the results are on the page and there is room to scroll.
  requestAnimationFrame(() => document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" }));
}
