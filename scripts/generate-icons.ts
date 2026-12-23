// One-off generator for public/favicon.svg and public/apple-touch-icon.png.
// Run: bun scripts/generate-icons.ts
// Both show "lm" in JetBrains Mono, baked as paths so they don't depend on installed fonts.
import { writeFile } from "node:fs/promises";
import opentype from "opentype.js";
import sharp from "sharp";

const INK = "#0a0a0a";
const PAPER = "#fafaf9";
const SIZE = 824;
const TILT = -7;

async function loadJetBrainsMono() {
	const css = await fetch(
		"https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@800",
	).then((res) => res.text());
	const url = css.match(/url\((https:[^)]+\.ttf)\)/)?.[1];
	if (!url) throw new Error("JetBrains Mono not found");
	return opentype.parse(await fetch(url).then((res) => res.arrayBuffer()));
}

const font = await loadJetBrainsMono();

/** "lm" tilted around the centre of the tile, `width` units wide before the tilt. */
function monogram({ width, widenM = 1, gap }: { width: number; widenM?: number; gap: number }) {
	const l = font.charToGlyph("l").getPath(0, 0, 1000);
	const m = font.charToGlyph("m").getPath(0, 0, 1000);
	const lBox = l.getBoundingBox();
	const mBox = m.getBoundingBox();
	const mLeft = lBox.x2 - lBox.x1 + gap;
	const total = mLeft + (mBox.x2 - mBox.x1) * widenM;
	const scale = width / total;
	const place = [
		`translate(${SIZE / 2} ${SIZE / 2}) rotate(${TILT})`,
		`scale(${scale.toFixed(3)} ${(scale * 1.12).toFixed(3)})`,
		`translate(${(-total / 2).toFixed(1)} ${(-(lBox.y1 + lBox.y2) / 2).toFixed(1)})`,
	].join(" ");
	return (
		`<g transform="${place}">` +
		`<path transform="translate(${(-lBox.x1).toFixed(1)} 0)" d="${l.toPathData(1)}"/>` +
		`<path transform="translate(${(mLeft - mBox.x1 * widenM).toFixed(1)} 0) scale(${widenM} 1)" d="${m.toPathData(1)}"/>` +
		"</g>"
	);
}

// No shadow and a wider m: at 16px the shadow fills the gaps between its three stems.
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}">
<style>.tile{fill:${INK}}.lm{fill:${PAPER}}@media (prefers-color-scheme:dark){.tile{fill:${PAPER}}.lm{fill:${INK}}}</style>
<rect class="tile" width="${SIZE}" height="${SIZE}" rx="186"/>
<g class="lm">${monogram({ width: 680, widenM: 1.2, gap: 70 })}</g>
</svg>
`;

// Square and opaque: iOS rounds the corners itself and paints transparent pixels black.
const letters = monogram({ width: 620, gap: 62 });
const homeScreen = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}">
<defs>
<pattern id="dots" width="15" height="15" patternUnits="userSpaceOnUse" patternTransform="rotate(25)"><circle cx="7.5" cy="7.5" r="5" fill="${PAPER}"/></pattern>
<mask id="shadow"><g fill="#fff" transform="translate(16 24)">${letters}</g></mask>
</defs>
<rect width="${SIZE}" height="${SIZE}" fill="${INK}"/>
<rect width="${SIZE}" height="${SIZE}" fill="url(#dots)" mask="url(#shadow)"/>
<g fill="${PAPER}" transform="translate(-10 -16)">${letters}</g>
</svg>`;

await writeFile("public/favicon.svg", favicon);
await sharp(Buffer.from(homeScreen), { density: 300 })
	.resize(180, 180)
	.flatten({ background: INK })
	.png()
	.toFile("public/apple-touch-icon.png");
console.log("wrote public/favicon.svg and public/apple-touch-icon.png");
