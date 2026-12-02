/* Decorative, bounded mouse trail. No changes to page controls or scene state. */
"use strict";
(() => {
  const layerClass = "park-interaction-trail";
  const stillAttr = "data-park-interaction-still";
  const quietSelector = '[data-motion-toggle][aria-pressed="true"]';
  const modalSelector = 'dialog[open], [role="dialog"][aria-modal="true"]:not([hidden]):not([aria-hidden="true"]), [role="alertdialog"][aria-modal="true"]:not([hidden]):not([aria-hidden="true"])';
  const svgNS = "http://www.w3.org/2000/svg";
  const maxLive = 6;
  const interval = 118;
  const minDistance = 21;
  const shades = [
    ["#d6b16d", "#684a2f", "#fff1bf"],
    ["#b6c88d", "#3d573b", "#f3f5cd"],
    ["#dba790", "#744d43", "#ffdfc4"],
    ["#a8c7bd", "#36534c", "#e7f3d9"]
  ];

  function start() {
    if (document.querySelector("." + layerClass)) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const mouse = matchMedia("(any-pointer: fine) and (any-hover: hover)");
    const root = document.documentElement;
    const layer = document.createElement("div");
    layer.className = layerClass;
    layer.setAttribute("aria-hidden", "true");
    layer.hidden = true;
    document.body.append(layer);

    const live = new Map();
    let blocked = true;
    let last = null;
    let shade = 0;

    function remove(fly) {
      clearTimeout(live.get(fly));
      live.delete(fly);
      fly.remove();
    }

    function clear() {
      for (const fly of live.keys()) remove(fly);
      last = null;
    }

    function sync() {
      const still = motion.matches || Boolean(document.querySelector(quietSelector));
      root.toggleAttribute(stillAttr, still);
      blocked = still || !mouse.matches || document.hidden || Boolean(document.querySelector(modalSelector));
      layer.hidden = blocked;
      if (blocked) clear();
    }

    function svgNode(name, attrs) {
      const element = document.createElementNS(svgNS, name);
      for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value);
      return element;
    }

    function wing(side) {
      const group = svgNode("g", { class: "park-butterfly-wing park-butterfly-wing--" + side });
      const art = svgNode("g", side === "right" ? { transform: "translate(32 0) scale(-1 1)" } : {});
      art.append(
        svgNode("path", { d: "M16 14C14 8 8 3 3 4 0 5 2 12 7 15 3 15 4 21 8 22 12 24 15 19 16 14Z", fill: "var(--park-wing)", stroke: "var(--park-edge)", "stroke-width": ".9" }),
        svgNode("path", { d: "M14 14c-3-3-6-5-9-6m8 8c-2 2-4 3-6 3", fill: "none", stroke: "var(--park-vein)", "stroke-width": "1.15", "stroke-linecap": "round" })
      );
      group.append(art);
      return group;
    }

    function flyAt(x, y, dx) {
      const fly = document.createElement("span");
      fly.className = "park-butterfly";
      fly.setAttribute("aria-hidden", "true");
      const colors = shades[shade++ % shades.length];
      const r = Math.random();
      const fade = 650 + Math.round(r * 215);
      const drift = (dx > 1 ? -1 : dx < -1 ? 1 : (shade % 2 ? 1 : -1)) * (16 + r * 20);
      const styles = {
        left: x + "px", top: y + "px",
        "--park-size": (15 + r * 5) + "px",
        "--park-drift": drift + "px",
        "--park-lift": (-23 - r * 21) + "px",
        "--park-turn": (drift * .6) + "deg",
        "--park-time": fade + "ms",
        "--park-wing": colors[0], "--park-edge": colors[1], "--park-vein": colors[2]
      };
      for (const [key, value] of Object.entries(styles)) fly.style.setProperty(key, value);
      const svg = svgNode("svg", { viewBox: "0 0 32 26", focusable: "false", "aria-hidden": "true" });
      svg.append(
        wing("left"), wing("right"),
        svgNode("path", { d: "M16 10v10m0-9-2-4m2 4 2-4", fill: "none", stroke: "var(--park-edge)", "stroke-width": "1.65", "stroke-linecap": "round" })
      );
      fly.append(svg);
      fly.addEventListener("animationend", (event) => {
        if (event.target === fly) remove(fly);
      });
      layer.append(fly);
      live.set(fly, setTimeout(() => remove(fly), fade + 160));
    }

    function onMove(event) {
      if (blocked || event.pointerType !== "mouse" || event.buttons || event.isPrimary === false) return;
      const now = performance.now();
      const x = event.clientX, y = event.clientY;
      if (last && (now - last.now < interval || Math.hypot(x - last.x, y - last.y) < minDistance)) return;
      if (live.size >= maxLive) return;
      const dx = last ? x - last.x : 0;
      last = { x, y, now };
      flyAt(x, y, dx);
    }

    const watcher = new MutationObserver((changes) => {
      if (changes.some(({ target, attributeName }) =>
        (attributeName === "aria-pressed" && target.matches("[data-motion-toggle]")) ||
        (attributeName === "open" && target.matches("dialog")) ||
        target.matches('[role="dialog"], [role="alertdialog"]'))) sync();
    });
    watcher.observe(root, { subtree: true, attributes: true, attributeFilter: ["aria-pressed", "open", "aria-modal", "aria-hidden", "hidden"] });
    motion.addEventListener("change", sync);
    mouse.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("blur", clear);
    window.addEventListener("pointermove", onMove, { passive: true });
    // Only reset spacing when the cursor leaves the viewport; emitted shapes can finish fading.
    root.addEventListener("pointerleave", () => { last = null; }, { passive: true });
    sync();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
