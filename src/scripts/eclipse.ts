import styles from "../styles/eclipse.css?inline";
import { kanjiPath } from "./kanji/eclipse";
import { addStyles } from "./lazyStyles";
import { sleep } from "./timing";

const SVG_NS = "http://www.w3.org/2000/svg";
const TOTAL_MS = 5600;
// Share of the timeline after which the veil hides the page (the 28% keyframe of ecVeil, plus a margin).
const NIGHTFALL = 0.3;
const STILL_MS = 2600;
// Height of the sun on the screen: above the middle, over the black ground.
const SUN_Y = 0.4;
const SPIKES = 120;
const FRINGE_FRAMES = 3;

const between = (min: number, max: number) => min + Math.random() * (max - min);

function layer(className: string) {
	const node = document.createElement("div");
	node.className = className;
	return node;
}

/**
 * Outline of the light that spills around the moon: a rim with short uneven spikes, as a pen would
 * draw it. In a box of 200 units where the moon has a radius of 50.
 */
function fringe(): string {
	const step = (2 * Math.PI) / SPIKES;
	const points: string[] = [];
	const add = (angle: number, radius: number) =>
		points.push(`${(Math.cos(angle) * radius).toFixed(1)} ${(Math.sin(angle) * radius).toFixed(1)}`);
	for (let index = 0; index < SPIKES; index++) {
		add(index * step, between(52.4, 53.8));
		// Mostly a rough rim; a spike now and then, rarely a long one.
		const draw = Math.random();
		const reach = draw < 0.07 ? between(60, 66) : draw < 0.35 ? between(56, 59.5) : between(53.6, 55.4);
		add((index + between(0.2, 0.8)) * step, reach);
	}
	return `M${points.join("L")}Z`;
}

/**
 * Picture of the clouds: blotches of ink frayed along pen strokes, in two passes hatched at different
 * angles. The noise is computed once, when the browser draws the picture.
 */
function clouds(): string {
	const seed = Math.round(between(1, 900));
	const grey = "1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 0 0 0 0 1";
	const pass = (id: string, offset: number, angle: number) => `
<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency=".003 .0075" numOctaves="4" seed="${seed + offset}"/>
<feColorMatrix values="${grey}" result="blots"/>
<feTurbulence type="fractalNoise" baseFrequency=".02 .5" numOctaves="2" seed="${seed + offset + 1}"/>
<feColorMatrix values="${grey}" result="strokes"/>
<feComposite in="blots" in2="strokes" operator="arithmetic" k1="0" k2="1" k3=".4" k4="-.2"/>
<feColorMatrix values="0 0 0 0 .02 0 0 0 0 .02 0 0 0 0 .02 8 0 0 0 -4.75"/>
</filter>
<rect x="-300" y="-400" width="2000" height="1600" transform="rotate(${angle} 700 400)" filter="url(#${id})"/>`;
	const svg = `<svg xmlns="${SVG_NS}" width="1400" height="800" preserveAspectRatio="none">${pass("a", 0, -13)}${pass("b", 7, 9)}</svg>`;
	return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/**
 * Grows a black sun out of the theme toggle under an ink sky, and leaves the page in the dark theme.
 * The theme is only ever changed by clicking the toggle, so its own handler stays the single writer.
 */
export async function eclipse(toggle: HTMLElement): Promise<void> {
	const applyTheme = (theme: "light" | "dark") => {
		const current = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
		if (current !== theme) toggle.click();
	};

	addStyles("eclipse-styles", styles);
	const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	const { left, top, width, height } = toggle.getBoundingClientRect();

	const sky = layer("ec-sky");
	sky.setAttribute("aria-hidden", "true");
	sky.style.setProperty("--ec-total", `${TOTAL_MS}ms`);
	sky.style.setProperty("--ec-cy", `${SUN_Y * 100}%`);
	sky.style.setProperty("--ec-dx", `${left + width / 2 - window.innerWidth / 2}px`);
	sky.style.setProperty("--ec-dy", `${top + height / 2 - window.innerHeight * SUN_Y}px`);

	const veil = layer("ec-veil");
	const cloudLayer = layer("ec-clouds");
	cloudLayer.style.backgroundImage = clouds();
	veil.append(cloudLayer, layer("ec-ground"));

	const rim = document.createElementNS(SVG_NS, "svg");
	rim.setAttribute("class", "ec-fringe");
	rim.setAttribute("viewBox", "-100 -100 200 200");
	rim.innerHTML = Array.from({ length: FRINGE_FRAMES }, () => `<path d="${fringe()}"/>`).join("");
	const disc = layer("ec-disc");
	disc.append(layer("ec-halo"), rim, layer("ec-moon"));

	const glyph = document.createElementNS(SVG_NS, "svg");
	glyph.setAttribute("class", "ec-kanji");
	glyph.setAttribute("viewBox", "-520 -520 1040 1040");
	glyph.innerHTML = `<path d="${kanjiPath}"/>`;
	sky.append(veil, disc, glyph, layer("ec-grain"));

	const skip = new AbortController();
	const onKeydown = (event: KeyboardEvent) => {
		if (event.key === "Escape") skip.abort();
	};
	document.addEventListener("keydown", onKeydown);

	// The clicks that trigger the eclipse may have left the page dark: night has to fall from daylight.
	if (!reduced) applyTheme("light");
	document.body.append(sky);

	try {
		if (reduced) {
			applyTheme("dark");
			await sleep(STILL_MS, skip.signal);
		} else {
			await sleep(TOTAL_MS * NIGHTFALL, skip.signal);
			applyTheme("dark");
			await sleep(TOTAL_MS * (1 - NIGHTFALL), skip.signal);
		}
	} catch (cause) {
		if (!skip.signal.aborted) throw cause;
	} finally {
		applyTheme("dark");
		document.removeEventListener("keydown", onKeydown);
		sky.remove();
	}
}
