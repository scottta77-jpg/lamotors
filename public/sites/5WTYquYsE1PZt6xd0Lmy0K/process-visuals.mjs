import { b as useRef, l as jsxs, o as jsx, y as useEffect } from "./react.Dxe_2v0O.mjs?v=lam19";

const STEP_IMAGES = {
  1: {
    src: "/images/process-step-1.jpg",
    srcSet: "/images/process-step-1-w600.jpg 600w, /images/process-step-1.jpg 1200w",
  },
  2: {
    src: "/images/process-step-2.jpg",
    srcSet: "/images/process-step-2-w600.jpg 600w, /images/process-step-2.jpg 1200w",
  },
  3: {
    src: "/images/process-step-3.jpg",
    srcSet: "/images/process-step-3-w600.jpg 600w, /images/process-step-3.jpg 1200w",
  },
  4: {
    src: "/images/process-step-4.jpg",
    srcSet: "/images/process-step-4-w600.jpg 600w, /images/process-step-4.jpg 1200w",
  },
};

const ACTIVE_ENTRIES = new Set();
let rafId = 0;
let listenersBound = false;
let reducedMotionMql = null;

function isReducedMotion() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  if (!reducedMotionMql) {
    reducedMotionMql = window.matchMedia("(prefers-reduced-motion: reduce)");
  }
  return reducedMotionMql.matches;
}

function runParallaxPass() {
  rafId = 0;
  if (typeof window === "undefined" || ACTIVE_ENTRIES.size === 0) return;

  if (isReducedMotion()) {
    for (const entry of ACTIVE_ENTRIES) {
      if (entry.layer && entry.lastY !== 0) {
        entry.layer.style.transform = "translate3d(0, 0px, 0)";
        entry.lastY = 0;
      }
    }
    return;
  }

  const vh = window.innerHeight || document.documentElement.clientHeight || 900;
  const writes = [];

  for (const entry of ACTIVE_ENTRIES) {
    const { container, layer } = entry;
    if (!container || !layer) continue;
    const rect = container.getBoundingClientRect();
    if (rect.height <= 0) continue;

    const center = rect.top + rect.height * 0.5;
    const halfSpan = vh * 0.5 + rect.height * 0.5;
    const raw = (center - vh * 0.5) / (halfSpan || 1);
    const clamped = raw < -1 ? -1 : raw > 1 ? 1 : raw;

    // Overscan wrapper is top: -18%, height: 136% (±18% buffer).
    // ±14.5% max travel (~118px total travel on desktop) gives rich parallax depth with zero edge gap.
    const maxShift = rect.height * 0.145;
    const y = Math.round(-clamped * maxShift * 100) / 100;

    if (entry.lastY !== y) {
      entry.lastY = y;
      writes.push([layer, y]);
    }
  }

  for (let i = 0; i < writes.length; i++) {
    writes[i][0].style.transform = `translate3d(0, ${writes[i][1]}px, 0)`;
  }
}

function scheduleParallax() {
  if (typeof window === "undefined" || rafId) return;
  rafId = window.requestAnimationFrame(runParallaxPass);
}

function bindListeners() {
  if (listenersBound || typeof window === "undefined") return;
  listenersBound = true;
  window.addEventListener("scroll", scheduleParallax, { passive: true });
  window.addEventListener("resize", scheduleParallax, { passive: true });
}

function unbindListenersIfEmpty() {
  if (!listenersBound || ACTIVE_ENTRIES.size > 0 || typeof window === "undefined") return;
  listenersBound = false;
  window.removeEventListener("scroll", scheduleParallax);
  window.removeEventListener("resize", scheduleParallax);
  if (rafId) {
    window.cancelAnimationFrame(rafId);
    rafId = 0;
  }
}

function LamProcessVisualCard({ step }) {
  const img = STEP_IMAGES[step];
  const containerRef = useRef(null);
  const layerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    const layer = layerRef.current;
    if (!container || !layer) return;

    const entry = { container, layer, lastY: null };
    ACTIVE_ENTRIES.add(entry);
    bindListeners();
    runParallaxPass();
    const initRaf = window.requestAnimationFrame(runParallaxPass);

    return () => {
      window.cancelAnimationFrame(initRaf);
      ACTIVE_ENTRIES.delete(entry);
      unbindListenersIfEmpty();
    };
  }, []);

  if (!img) return null;

  return jsxs("div", {
    ref: containerRef,
    "aria-hidden": true,
    className: `lam-proc-bg lam-proc-bg-${step}`,
    "data-framer-name": "Card Background",
    children: [
      jsx("div", {
        ref: layerRef,
        className: "lam-proc-bg-parallax",
        children: jsx("img", {
          alt: "",
          className: `lam-proc-bg-img lam-proc-bg-img-${step}`,
          decoding: "async",
          loading: "lazy",
          sizes: "(max-width: 809px) 92vw, (max-width: 1199px) 46vw, 25vw",
          src: img.src,
          srcSet: img.srcSet,
        }),
      }),
      jsx("div", {
        className: "lam-proc-bg-scrim",
      }),
    ],
  });
}

export function lamProcessVisual(step) {
  return jsx(LamProcessVisualCard, { step });
}
