import { l as jsxs, o as jsx } from "./react.Dxe_2v0O.mjs?v=lam15";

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

export function lamProcessVisual(step) {
  const img = STEP_IMAGES[step];
  if (!img) return null;
  return jsxs("div", {
    "aria-hidden": true,
    className: `lam-proc-bg lam-proc-bg-${step}`,
    "data-framer-name": "Card Background",
    children: [
      jsx("img", {
        alt: "",
        className: `lam-proc-bg-img lam-proc-bg-img-${step}`,
        decoding: "async",
        loading: "lazy",
        sizes: "(max-width: 809px) 92vw, (max-width: 1199px) 46vw, 25vw",
        src: img.src,
        srcSet: img.srcSet,
      }),
      jsx("div", {
        className: "lam-proc-bg-scrim",
      }),
    ],
  });
}
