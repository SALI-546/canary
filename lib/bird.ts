import type { Level } from "./verdict";

/** The drawing itself, upright, feet at y=152 of 200. Kept as markup because share images need it as a file. */
export function birdMarkup(level: Level): string {
  const crest = { green: "M70 34c-6-11 1-19 11-18-5 5-5 11 0 17z", amber: "M58 36l-8-20 17 12 5-20 10 18 15-12-5 24z", red: "" }[level];
  const beak = level === "green"
    ? `<path d="M40 51L10 47l28 17z" fill="#ff8f3a"/><path d="M39 66L17 78l23-2z" fill="#e8752a"/>`
    : `<path d="M40 54L12 64l28 10c-3-7-3-13 0-20z" fill="#ff8f3a"/><path d="M14 64l24 2" stroke="#c95c16" stroke-width="2.5" stroke-linecap="round"/>`;
  const eye = level === "red"
    ? `<path d="M58 50l13 13M71 50L58 63" stroke="#1a1400" stroke-width="5" stroke-linecap="round"/>`
    : `<circle cx="64" cy="57" r="${level === "amber" ? 7.5 : 6.5}" fill="#1a1400"/><circle cx="61.5" cy="54.5" r="2.3" fill="#fff"/>`;
  return `<path d="M134 116l52 14c5 1.5 5 8 0 9l-50 4z" fill="#d99a0b"/><path d="M130 128l46 22c4 2.5 2 8-3 7l-50-13z" fill="#b97f04"/>
<path d="M92 142v12M112 142v12M85 154h14M105 154h14" stroke="#e8752a" stroke-width="5" stroke-linecap="round" fill="none"/>
${crest && `<path d="${crest}" fill="#f5b81e"/>`}
<path d="M72 30C50 30 36 46 37 66c.5 10 4 17 7 25 1 31 22 55 56 55 32 0 52-20 52-44 0-18-12-28-26-35-12-6-18-12-23-20-6-10-17-17-31-17z" fill="#ffd23f"/>
<path d="M49 103c3 24 23 37 45 37-13-9-21-23-21-39-9-3-18-2-24 2z" fill="#ffe99c"/>
<path d="M100 90c22-8 50 4 56 27-16 13-44 13-54-2-5-8-6-18-2-25z" fill="#f5b81e"/>
<path d="M113 108c10 3 23 2 33-4M118 119c9 2 20 1 29-4" stroke="#d99a0b" stroke-width="3.5" stroke-linecap="round" fill="none"/>
<ellipse cx="58" cy="79" rx="8" ry="5" fill="#ff9d4d" opacity=".55"/>${beak}${eye}${level === "amber" ? `<path d="M54 45l14-5" stroke="#1a1400" stroke-width="4" stroke-linecap="round"/>` : ""}`;
}

/** The same bird as an image address, perched or hanging, for places that can't run our CSS. */
export function birdImage(level: Level): string {
  const red = level === "red";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="400" height="400"><path d="M8 ${red ? 44 : 152}H192" stroke="#4a4459" stroke-width="6" stroke-linecap="round"/><g transform="${red ? "translate(0 -108) rotate(180 100 152)" : ""}">${birdMarkup(level)}</g></svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}
