import type { ActiveSeason } from "@afreqa/core";

const HAT_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 52" fill="none">` +
    `<path d="M12 36C13 18 27 8 44 10C51 11 55 16 54 22C47 19 39 20 35 24C31 28 33 34 36 36H12Z" fill="#dc2626" stroke="#991b1b" stroke-width="1.5"/>` +
    `<circle cx="54" cy="21" r="6" fill="#f8fafc"/>` +
    `<rect x="8" y="34" width="34" height="10" rx="5" fill="#f8fafc"/>` +
    `</svg>`,
);

const SNOW_CAP_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 14" preserveAspectRatio="none" fill="none">` +
    `<path d="M2 8C2 3 9 1 24 1C39 1 46 3 46 8C42 12 38 7 33 10C28 13 24 8 19 11C14 13 9 8 5 10C3 11 2 9 2 8Z" fill="#f8fafc" fill-opacity="0.92"/>` +
    `</svg>`,
);

const LIGHTS_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="16" viewBox="0 0 160 16" fill="none">` +
    `<path d="M0 2Q20 9 40 2T80 2T120 2T160 2" stroke="#52525b" stroke-width="1.2" fill="none"/>` +
    `<ellipse cx="20" cy="9" rx="3" ry="4.5" fill="#ec4899"/>` +
    `<ellipse cx="60" cy="9" rx="3" ry="4.5" fill="#fbbf24"/>` +
    `<ellipse cx="100" cy="9" rx="3" ry="4.5" fill="#ec4899"/>` +
    `<ellipse cx="140" cy="9" rx="3" ry="4.5" fill="#10b981"/>` +
    `</svg>`,
);

const LIGHTS_ALT_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="16" viewBox="0 0 160 16" fill="none">` +
    `<ellipse cx="40" cy="7" rx="2.5" ry="3.8" fill="#e11d48"/>` +
    `<ellipse cx="120" cy="7" rx="2.5" ry="3.8" fill="#ec4899"/>` +
    `</svg>`,
);

const CHRISTMAS_CSS = `
[data-season="christmas"] {
  --season-accent: #ec4899;
  --season-gold: #fbbf24;
  --season-red: #dc2626;
  --season-green: #10b981;
  --season-snow: #f8fafc;
}

@keyframes afq-twinkle {
  0%, 100% { opacity: 0.72; }
  50% { opacity: 1; }
}

@keyframes afq-snow-fall {
  0% { background-position: 0 -120px, 40px -240px; }
  100% { background-position: 24px 600px, -16px 480px; }
}

/* Single Santa hat on every main page H1 unless opted out with data-no-hat */
[data-season="christmas"] main h1:not([data-no-hat]) {
  position: relative;
  padding-block-start: 0.3em;
}

[data-season="christmas"] main h1:not([data-no-hat])::before {
  content: "";
  position: absolute;
  inset-block-start: -0.38em;
  inset-inline-start: -0.22em;
  width: 0.92em;
  height: 0.74em;
  background-image: url("data:image/svg+xml,${HAT_SVG}");
  background-size: contain;
  background-repeat: no-repeat;
  pointer-events: none;
  transform: rotate(-10deg);
}

[data-season="christmas"] main .text-center h1:not([data-no-hat])::before,
[data-season="christmas"] main h1.text-center:not([data-no-hat])::before {
  inset-inline-start: 50%;
  transform: translateX(-50%) rotate(-6deg);
}

/* Hero headline bespoke letter hats, snow caps, and light string */
[data-season="christmas"] .afq-hero-hl {
  position: relative;
  padding-block-start: 0.25em;
  padding-block-end: 0.35em;
}

[data-season="christmas"] .afq-hero-hl::after {
  content: "";
  position: absolute;
  inset-inline: 8%;
  inset-block-end: 0;
  height: 16px;
  background-image: url("data:image/svg+xml,${LIGHTS_SVG}");
  background-repeat: repeat-x;
  background-position: center bottom;
  pointer-events: none;
  animation: afq-twinkle 4.4s ease-in-out infinite;
}

[data-season="christmas"] .afq-hl-c {
  position: relative;
  display: inline-block;
}

[data-season="christmas"] .afq-hl-hat::before {
  content: "";
  position: absolute;
  inset-block-start: -0.44em;
  inset-inline-start: -0.14em;
  width: 0.78em;
  height: 0.62em;
  background-image: url("data:image/svg+xml,${HAT_SVG}");
  background-size: contain;
  background-repeat: no-repeat;
  pointer-events: none;
  transform: rotate(-12deg);
}

[data-season="christmas"] .afq-hl-snow::after {
  content: "";
  position: absolute;
  inset-block-start: -0.04em;
  inset-inline: 0.02em;
  height: 0.2em;
  background-image: url("data:image/svg+xml,${SNOW_CAP_SVG}");
  background-size: 100% 100%;
  background-repeat: no-repeat;
  pointer-events: none;
}

/* Public header & Admin header bottom-edge light string */
[data-season="christmas"] .afq-hdr,
[data-season="christmas"] .afq-adm-bar {
  position: relative;
}

[data-season="christmas"] .afq-hdr::after,
[data-season="christmas"] .afq-adm-bar::after,
[data-season="christmas"] .afq-adm-side-top::after {
  content: "";
  position: absolute;
  inset-inline: 0;
  inset-block-end: -14px;
  height: 14px;
  background-image: url("data:image/svg+xml,${LIGHTS_SVG}"), url("data:image/svg+xml,${LIGHTS_ALT_SVG}");
  background-repeat: repeat-x;
  background-position: 0 0, 0 0;
  pointer-events: none;
  z-index: 1;
  animation: afq-twinkle 4.8s ease-in-out infinite;
}

[data-season="christmas"] .afq-adm-side-top {
  position: relative;
}

/* Public footer festive divider */
[data-season="christmas"] .afq-ftr::before {
  content: "";
  position: absolute;
  inset-inline: 0;
  inset-block-start: 0;
  height: 14px;
  background-image: url("data:image/svg+xml,${LIGHTS_SVG}");
  background-repeat: repeat-x;
  background-position: center top;
  pointer-events: none;
  opacity: 0.85;
}

/* Public-only subtle CSS snowfall */
@media (min-width: 640px) {
  [data-season="christmas"] .afq-pub-shell::after {
    content: "";
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 5;
    opacity: 0.38;
    background-image:
      radial-gradient(2px 2px at 40px 60px, var(--season-snow) 60%, transparent 100%),
      radial-gradient(2.5px 2.5px at 140px 160px, var(--season-snow) 60%, transparent 100%),
      radial-gradient(1.5px 1.5px at 260px 90px, var(--season-snow) 60%, transparent 100%),
      radial-gradient(2px 2px at 360px 210px, var(--season-snow) 60%, transparent 100%),
      radial-gradient(2px 2px at 480px 40px, var(--season-snow) 60%, transparent 100%),
      radial-gradient(1.5px 1.5px at 560px 260px, var(--season-snow) 60%, transparent 100%);
    background-size: 600px 600px, 480px 480px;
    animation: afq-snow-fall 22s linear infinite;
  }
}

@media (prefers-reduced-motion: reduce) {
  [data-season="christmas"] .afq-hero-hl::after,
  [data-season="christmas"] .afq-hdr::after,
  [data-season="christmas"] .afq-adm-bar::after,
  [data-season="christmas"] .afq-adm-side-top::after {
    animation: none;
  }
  [data-season="christmas"] .afq-pub-shell::after {
    display: none;
    animation: none;
  }
}

@media (prefers-reduced-data: reduce) {
  [data-season="christmas"] .afq-pub-shell::after {
    display: none;
    animation: none;
  }
}
`;

export function SeasonalStyles({ season }: { season: ActiveSeason | null }) {
  if (season !== "christmas") {
    return null;
  }
  return <style id="afq-seasonal-css" dangerouslySetInnerHTML={{ __html: CHRISTMAS_CSS }} />;
}
