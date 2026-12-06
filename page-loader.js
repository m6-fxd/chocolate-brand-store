(() => {
  const loader = document.querySelector("#page-loader");
  if (!loader) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const minimumDuration = reducedMotion ? 250 : 1700;
  const startedAt = performance.now();
  let dismissScheduled = false;
  const dismissLoader = () => {
    if (dismissScheduled) return;
    dismissScheduled = true;
    window.setTimeout(() => {
      loader.classList.add("is-leaving");
      window.setTimeout(() => loader.remove(), 500);
    }, Math.max(0, minimumDuration - (performance.now() - startedAt)));
  };

  if (document.readyState === "complete") dismissLoader();
  else window.addEventListener("load", dismissLoader, { once: true });
  window.setTimeout(dismissLoader, 7000);
})();
