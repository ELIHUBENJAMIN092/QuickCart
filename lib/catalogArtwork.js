import sharp from "sharp";

// Estelas de luz verdes y rojas inspiradas en el arte de portada de COMPEL.
// Se dibujan con SVG y se rasterizan una sola vez; el resultado se reutiliza
// en todas las peticiones del proceso.

function seededRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function strandPaths({ width, height, seed, crisp }) {
  const random = seededRandom(seed);
  const paths = [];
  const palette = ["green", "lime", "red", "orange"];

  if (!crisp) {
    for (let index = 0; index < 4; index += 1) {
      const base = height * (0.32 + index * 0.12);
      const swing = height * (0.08 + random() * 0.16);
      const rise = height * (0.1 + random() * 0.14);
      const thickness = height * (0.16 + random() * 0.14);
      paths.push(
        `<path d="M${-width * 0.05} ${base} C ${width * 0.18} ${base - rise * 2.2}, ${width * 0.4} ${base - rise * 1.6}, ${width * 0.62} ${base - swing} S ${width * 0.88} ${base + swing}, ${width * 1.05} ${base - swing * 0.6} L ${width * 1.05} ${base - swing * 0.6 + thickness} C ${width * 0.86} ${base + swing + thickness}, ${width * 0.6} ${base - swing + thickness}, ${width * 0.4} ${base - rise * 1.6 + thickness} S ${width * 0.16} ${base - rise * 2.2 + thickness}, ${-width * 0.05} ${base + thickness} Z" fill="url(#${palette[index % palette.length]})" opacity="${0.62 + random() * 0.28}" transform="skewY(${3 + index * 2})"/>`
      );
    }
    return paths.join("");
  }

  for (let index = 0; index < 9; index += 1) {
    const base = height * (0.34 + index * 0.045);
    const swing = height * (0.03 + random() * 0.1);
    const rise = height * (0.04 + random() * 0.1);
    const color = palette[index % palette.length];
    const stroke = index % 3 === 0 ? "#e9ffc2" : `url(#${color})`;
    paths.push(
      `<path d="M${-width * 0.05} ${base} C ${width * 0.2} ${base - rise * 2}, ${width * 0.42} ${base - rise * 1.4}, ${width * 0.64} ${base - swing} S ${width * 0.9} ${base + swing}, ${width * 1.05} ${base - swing * 0.5}" stroke="${stroke}" stroke-width="${1 + random() * 1.8}" opacity="${0.35 + random() * 0.5}"/>`
    );
  }
  return paths.join("");
}

function artworkSvg(width, height, seed) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid slice">
<defs>
<linearGradient id="green" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#03140a"/><stop offset=".3" stop-color="#0c4a1c"/><stop offset=".6" stop-color="#3fae2a"/><stop offset=".85" stop-color="#8DC63F"/><stop offset="1" stop-color="#d6f78c"/></linearGradient>
<linearGradient id="lime" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#08180a"/><stop offset=".5" stop-color="#2c8c22"/><stop offset=".82" stop-color="#a5df52"/><stop offset="1" stop-color="#e8fbb0"/></linearGradient>
<linearGradient id="red" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#190605"/><stop offset=".5" stop-color="#8a1d19"/><stop offset=".82" stop-color="#e0403b"/><stop offset="1" stop-color="#ff9a5c"/></linearGradient>
<linearGradient id="orange" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#140802"/><stop offset=".55" stop-color="#a13a10"/><stop offset=".85" stop-color="#ff7a1a"/><stop offset="1" stop-color="#ffcf6b"/></linearGradient>
<linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#07080B"/><stop offset=".3" stop-color="#07080B" stop-opacity=".05"/><stop offset=".72" stop-color="#07080B" stop-opacity=".4"/><stop offset="1" stop-color="#07080B" stop-opacity=".88"/></linearGradient>
<filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${Math.max(10, height * 0.04)}"/></filter>
<filter id="crisp" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.5"/></filter>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>
</defs>
<rect width="${width}" height="${height}" fill="#060709"/>
<g filter="url(#soft)">${strandPaths({ width, height, seed, crisp: false })}</g>
<g filter="url(#crisp)"><g stroke-linecap="round" fill="none">${strandPaths({ width, height, seed: seed + 7, crisp: true })}</g></g>
<rect width="${width}" height="${height}" fill="url(#shade)"/>
<rect width="${width}" height="${height}" filter="url(#grain)" opacity=".07"/>
</svg>`;
}

let trailPromise;
let coverPromise;

export function catalogTrailPng() {
  trailPromise ??= sharp(Buffer.from(artworkSvg(2400, 620, 20261))).png().toBuffer();
  return trailPromise;
}

export function catalogCoverPng() {
  coverPromise ??= sharp(Buffer.from(artworkSvg(1684, 1190, 20266))).png().toBuffer();
  return coverPromise;
}
