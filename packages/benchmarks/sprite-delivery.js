window.runDelivery = async (mode, key, asset) => {
  const stage = document.getElementById("stage");
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("width", "100");
  svg.setAttribute("height", "100");
  const source =
    mode === "inline"
      ? Array.from({ length: 100 }, (_, i) => `<path d="M${i} 0h1v10z"/>`).join("")
      : `<use href="${asset}?run=${encodeURIComponent(key)}#artwork"/>`;
  const start = performance.now();
  svg.innerHTML = source;
  stage.replaceChildren(svg);
  let bbox;
  while (performance.now() - start < 5000) {
    bbox = svg.getBBox();
    if (bbox.width === 100 && bbox.height === 10) break;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  const geometryReadyMs = performance.now() - start;
  const frameStart = performance.now();
  const frameAvailable = await new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), 250);
    requestAnimationFrame(() => {
      clearTimeout(timer);
      resolve(true);
    });
  });
  return {
    mode,
    key,
    geometryReadyMs,
    width: bbox.width,
    height: bbox.height,
    frameAvailable,
    frameWaitMs: performance.now() - frameStart,
    visibility: document.visibilityState,
  };
};
