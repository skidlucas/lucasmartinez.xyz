import styles from "../styles/swordCut.css?inline";
import { kanjiCount, kanjiPath, kanjiWidth } from "./kanji/cut";
import { addStyles } from "./lazyStyles";
import { animate, sleep } from "./timing";

interface Point {
	x: number;
	y: number;
}

export interface Gesture {
	from: Point;
	to: Point;
}

interface CutLine extends Gesture {
	dir: Point;
	normal: Point;
	length: number;
}

const SVG_NS = "http://www.w3.org/2000/svg";
const OVERSHOOT = 30;
const DRAW_MS = 220;
const PAUSE_MS = 450;
const SLIP_MS = 520;
const HOLD_MS = 550;
const PAPER_MS = 260;
const REST_MS = 900;
const DRY_MS = 600;
const STILL_MS = 1800;
// How far each half slides along the cut. A share of the viewport width, capped: on a narrow
// screen a longer slide would push the text off the edge.
const SLIP_ALONG = 0.045;
const SLIP_ALONG_MAX = 48;
const SLIP_APART = 3;
// The name is uncovered in passes of a few hairs each, one character after the other.
const WRITE_ROWS = 4;
const WRITE_HAIRS = 5;
const WRITE_STEP_MS = 32;
const WRITE_PASS_MS = 140;
const NAME_MARGIN = 16;

function svg<K extends keyof SVGElementTagNameMap>(
	tag: K,
	attributes: Record<string, string | number> = {},
): SVGElementTagNameMap[K] {
	const node = document.createElementNS(SVG_NS, tag);
	for (const [name, value] of Object.entries(attributes)) {
		node.setAttribute(name, String(value));
	}
	return node;
}

const between = (min: number, max: number) => min + Math.random() * (max - min);
const clamp = (value: number, min: number, max: number) =>
	Math.min(Math.max(value, min), max);
const points = (list: Point[]) =>
	list.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** A diagonal cut through the middle of the screen, for triggers that carry no gesture. */
function randomGesture(): Gesture {
	const angle = (between(18, 40) * Math.PI) / 180;
	const side = Math.random() < 0.5 ? 1 : -1;
	const from = {
		x: window.innerWidth * between(0.4, 0.6),
		y: window.innerHeight * between(0.42, 0.58),
	};
	return {
		from,
		to: { x: from.x + Math.cos(angle) * side, y: from.y + Math.sin(angle) },
	};
}

/** Extends the gesture into a line that crosses the whole viewport. */
function cutLine({ from, to }: Gesture): CutLine {
	const span = Math.hypot(to.x - from.x, to.y - from.y);
	const dir = { x: (to.x - from.x) / span, y: (to.y - from.y) / span };
	let enter = Number.NEGATIVE_INFINITY;
	let leave = Number.POSITIVE_INFINITY;
	for (const [origin, delta, size] of [
		[from.x, dir.x, window.innerWidth],
		[from.y, dir.y, window.innerHeight],
	]) {
		if (Math.abs(delta) < 1e-6) continue;
		const a = (-OVERSHOOT - origin) / delta;
		const b = (size + OVERSHOOT - origin) / delta;
		enter = Math.max(enter, Math.min(a, b));
		leave = Math.min(leave, Math.max(a, b));
	}
	return {
		from: { x: from.x + dir.x * enter, y: from.y + dir.y * enter },
		to: { x: from.x + dir.x * leave, y: from.y + dir.y * leave },
		dir,
		normal: { x: -dir.y, y: dir.x },
		length: leave - enter,
	};
}

/** The part of the viewport lying on one side of the line. */
function viewportSide(line: CutLine, sign: 1 | -1): Point[] {
	const { innerWidth: width, innerHeight: height } = window;
	const corners = [
		{ x: 0, y: 0 },
		{ x: width, y: 0 },
		{ x: width, y: height },
		{ x: 0, y: height },
	];
	const distance = ({ x, y }: Point) =>
		sign * ((x - line.from.x) * line.normal.x + (y - line.from.y) * line.normal.y);

	const side: Point[] = [];
	corners.forEach((corner, index) => {
		const next = corners[(index + 1) % corners.length];
		const here = distance(corner);
		const there = distance(next);
		if (here >= 0) side.push(corner);
		if (here * there < 0) {
			const t = here / (here - there);
			side.push({
				x: corner.x + (next.x - corner.x) * t,
				y: corner.y + (next.y - corner.y) * t,
			});
		}
	});
	return side;
}

type Along = (t: number, offset?: number) => Point;

interface Box {
	x: number;
	y: number;
	width: number;
	height: number;
}

/**
 * A mask that uncovers a drawing in passes, in the order given. Each pass is a few hairs that do not
 * start together, so the edge of what appears is ragged like the tip of a brush.
 */
function createWriting(bounds: Box, passes: Box[]) {
	const mask = svg("mask", { id: "cut-name", maskUnits: "userSpaceOnUse", ...bounds });
	const hairs = passes.flatMap((pass, index) =>
		Array.from({ length: WRITE_HAIRS }, (_, hair) => {
			const y = pass.y + ((hair + 0.5) / WRITE_HAIRS) * pass.height;
			const line = svg("line", {
				x1: pass.x,
				y1: y + 3,
				x2: pass.x + pass.width,
				y2: y - 3,
				stroke: "#fff",
				"stroke-width": (pass.height / WRITE_HAIRS) * 1.6,
				pathLength: 1,
				"stroke-dasharray": 1,
				"stroke-dashoffset": 1,
			});
			mask.append(line);
			return { line, delay: index * WRITE_STEP_MS + between(0, 30) };
		}),
	);
	return {
		mask,
		show() {
			hairs.forEach(({ line }) => line.setAttribute("stroke-dashoffset", "0"));
		},
		write: (signal: AbortSignal) =>
			Promise.all(
				hairs.map(({ line, delay }) =>
					animate(
						line,
						{ strokeDashoffset: [1, 0] },
						{ duration: WRITE_PASS_MS, delay, easing: "cubic-bezier(0.3, 0.6, 0.3, 1)" },
						signal,
					),
				),
			),
	};
}

/** 宮本武蔵, written beside the stroke and clear of it whatever its angle. */
function createName(line: CutLine, weight: number, at: Along) {
	const { innerWidth: width, innerHeight: height } = window;
	const size = Math.min(
		clamp(Math.min(width, height) * 0.2, 64, 150),
		((width - NAME_MARGIN * 4) / kanjiWidth) * 1000,
	);
	const halfWidth = ((kanjiWidth / 1000) * size) / 2 + NAME_MARGIN;
	const halfHeight = size / 2 + NAME_MARGIN;
	const clearance =
		halfWidth * Math.abs(line.normal.x) + halfHeight * Math.abs(line.normal.y) + weight;
	// Keeping the name on screen can push it back onto the stroke: of the two sides of the cut, take
	// the one where it ends up furthest from the line, the upper one first.
	const upward = line.normal.y < 0 ? 1 : -1;
	const [centre] = [upward, -upward]
		.map((side) => {
			const middle = at(0.5, side * clearance);
			const spot = {
				x: clamp(middle.x, halfWidth, width - halfWidth),
				y: clamp(middle.y, halfHeight + 56, height - halfHeight),
			};
			const gapToLine = Math.abs(
				(spot.x - line.from.x) * line.normal.x + (spot.y - line.from.y) * line.normal.y,
			);
			return [spot, gapToLine] as const;
		})
		.sort(([, a], [, b]) => b - a)[0];

	const left = centre.x - halfWidth;
	const top = centre.y - halfHeight;
	const box = { x: left, y: top, width: halfWidth * 2, height: halfHeight * 2 };

	// Left to right and top to bottom, one character after the other.
	const column = box.width / kanjiCount;
	const row = box.height / WRITE_ROWS;
	const passes = Array.from({ length: kanjiCount * WRITE_ROWS }, (_, index) => ({
		x: left + Math.floor(index / WRITE_ROWS) * column,
		y: top + (index % WRITE_ROWS) * row,
		width: column,
		height: row,
	}));
	const writing = createWriting(box, passes);

	// The mask is laid out in screen units, so it goes on a group that carries no transform.
	const node = svg("g", { mask: "url(#cut-name)" });
	node.append(
		svg("path", {
			d: kanjiPath,
			transform: `translate(${centre.x} ${centre.y}) scale(${size / 1000})`,
		}),
	);

	return { mask: writing.mask, node, show: writing.show, write: writing.write };
}

function createInk(line: CutLine) {
	const { innerWidth: width, innerHeight: height } = window;
	const weight = clamp(Math.min(width, height) * 0.022, 10, 20);
	const at: Along = (t, offset = 0) => ({
		x: line.from.x + line.dir.x * line.length * t + line.normal.x * offset,
		y: line.from.y + line.dir.y * line.length * t + line.normal.y * offset,
	});
	// A brush stroke: it swells as the brush lands, then thins out as it lifts.
	const profile = (t: number) =>
		t < 0.06 ? Math.sqrt(t / 0.06) : 1 - 0.88 * ((t - 0.06) / 0.94) ** 1.6;

	// Each edge wanders slowly, with a little grain on top: random widths alone read as saw teeth.
	const edge = () => {
		const [slow, fast] = [between(0, 6.3), between(0, 6.3)];
		return (t: number) =>
			1 + 0.16 * Math.sin(t * 23 + slow) + 0.07 * Math.sin(t * 71 + fast) + between(-0.03, 0.03);
	};
	const [leftEdge, rightEdge] = [edge(), edge()];
	const samples = Math.round(line.length / 6);
	const left: Point[] = [];
	const right: Point[] = [];
	for (let index = 0; index <= samples; index++) {
		const t = index / samples;
		const half = (weight / 2) * profile(t);
		left.push(at(t, half * leftEdge(t)));
		right.push(at(t, -half * rightEdge(t)));
	}
	const stroke = svg("polygon", {
		points: points([...left, ...right.reverse()]),
		mask: "url(#cut-reveal)",
	});

	const reveal = svg("line", {
		x1: line.from.x,
		y1: line.from.y,
		x2: line.to.x,
		y2: line.to.y,
		stroke: "#fff",
		"stroke-width": weight * 4,
		pathLength: 1,
		"stroke-dasharray": 1,
		"stroke-dashoffset": 1,
	});
	const mask = svg("mask", {
		id: "cut-reveal",
		maskUnits: "userSpaceOnUse",
		x: 0,
		y: 0,
		width,
		height,
	});
	mask.append(reveal);
	// Gaps left by the bristles once the brush runs dry.
	for (let index = 0; index < 7; index++) {
		const offset = between(-0.42, 0.42) * weight;
		const start = between(0.3, 0.7);
		mask.append(
			svg("polyline", {
				points: points(
					[start, (start + 1) / 2, 1].map((t) => at(t, offset * profile(t))),
				),
				fill: "none",
				stroke: "#000",
				"stroke-width": between(0.7, 1.8),
			}),
		);
	}

	const splatter = Array.from({ length: 14 }, () => {
		const t = Math.random() ** 2 * 0.6;
		const side = Math.random() < 0.5 ? 1 : -1;
		const { x, y } = at(t, side * (weight * 0.7 + Math.random() ** 2 * 54));
		const radius = between(0.8, 4.2);
		const drop = svg("ellipse", {
			cx: x,
			cy: y,
			rx: radius * between(1, 2.2),
			ry: radius,
			transform: `rotate(${(Math.atan2(line.dir.y, line.dir.x) * 180) / Math.PI} ${x} ${y})`,
			opacity: 0,
		});
		return { drop, t };
	});

	const name = createName(line, weight, at);

	const node = svg("svg", {
		class: "cut-ink",
		"aria-hidden": "true",
		viewBox: `0 0 ${width} ${height}`,
	});
	const defs = svg("defs");
	defs.append(mask, name.mask);
	node.append(defs, stroke, ...splatter.map(({ drop }) => drop), name.node);

	return {
		node,
		/** The finished drawing, with no animation. */
		show() {
			reveal.setAttribute("stroke-dashoffset", "0");
			splatter.forEach(({ drop }) => drop.setAttribute("opacity", "1"));
			name.show();
		},
		draw(signal: AbortSignal) {
			for (const { drop, t } of splatter) {
				drop.style.transformOrigin = `${drop.getAttribute("cx")}px ${drop.getAttribute("cy")}px`;
				void animate(
					drop,
					{ opacity: [0, 1], transform: ["scale(0)", "scale(1)"] },
					{ duration: 90, delay: t * DRAW_MS, easing: "ease-out" },
					signal,
				).catch(() => {});
			}
			return animate(
				reveal,
				{ strokeDashoffset: [1, 0] },
				{ duration: DRAW_MS, easing: "cubic-bezier(0.3, 0.7, 0.2, 1)" },
				signal,
			);
		},
		write: name.write,
		dry(signal: AbortSignal) {
			return animate(node, { opacity: [1, 0] }, { duration: DRY_MS, easing: "ease-in" }, signal);
		},
	};
}

/** Two copies of the page as it is on screen, each clipped to one side of the line. */
function createStage(line: CutLine) {
	const node = document.createElement("div");
	node.className = "cut-stage";
	node.setAttribute("aria-hidden", "true");
	node.inert = true;

	// Scripts never run twice, and custom elements (the dev toolbar) would mount again.
	const sources = Array.from(document.body.children).filter(
		(child) =>
			!["SCRIPT", "STYLE", "NOSCRIPT"].includes(child.tagName) &&
			!child.tagName.includes("-") &&
			!child.classList.contains("cut-ink"),
	);
	const top = -window.scrollY;
	const height = document.documentElement.scrollHeight;

	const halves = ([1, -1] as const).map((sign) => {
		const half = document.createElement("div");
		half.className = "cut-half";
		half.style.clipPath = `polygon(${viewportSide(line, sign)
			.map(({ x, y }) => `${x.toFixed(1)}px ${y.toFixed(1)}px`)
			.join(", ")})`;
		// The copies keep their ids: #theme-toggle is styled through its id, and the
		// originals come first in the document so lookups still reach them.
		const page = document.createElement("div");
		page.className = "cut-page";
		page.style.top = `${top}px`;
		page.style.height = `${height}px`;
		page.append(...sources.map((source) => source.cloneNode(true)));
		half.append(page);
		node.append(half);

		const along = Math.min(SLIP_ALONG_MAX, window.innerWidth * SLIP_ALONG);
		const x = sign * (line.dir.x * along + line.normal.x * SLIP_APART);
		const y = sign * (line.dir.y * along + line.normal.y * SLIP_APART);
		return { half, apart: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` };
	});

	return {
		node,
		slip: (signal: AbortSignal) =>
			Promise.all(
				halves.map(({ half, apart }) =>
					animate(
						half,
						{ transform: ["translate(0, 0)", apart] },
						{ duration: SLIP_MS, easing: "cubic-bezier(0.7, 0, 0.25, 1)" },
						signal,
					),
				),
			),
	};
}

/**
 * Draws an ink stroke along the gesture and lets the page slip apart along it. Then the page gives
 * way to blank paper where the name of the swordsman is written, before everything fades back to the
 * page.
 */
export async function swordCut(gesture?: Gesture): Promise<void> {
	addStyles("sword-cut-styles", styles);
	const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	const line = cutLine(gesture ?? randomGesture());
	const abort = new AbortController();
	const { signal } = abort;
	const stop = () => abort.abort();
	const onKeydown = (event: KeyboardEvent) => {
		if (event.key === "Escape") stop();
	};

	const ink = createInk(line);
	const paper = document.createElement("div");
	paper.className = "cut-paper";
	paper.setAttribute("aria-hidden", "true");
	let stage: ReturnType<typeof createStage> | undefined;
	document.addEventListener("keydown", onKeydown);
	window.addEventListener("resize", stop);
	document.body.append(ink.node);

	try {
		if (reduced) {
			paper.style.opacity = "1";
			ink.node.before(paper);
			ink.show();
			await sleep(STILL_MS, signal);
			return;
		}

		await ink.draw(signal);
		await sleep(PAUSE_MS, signal);

		stage = createStage(line);
		ink.node.before(stage.node);
		// The copies are a picture of the page at this scroll position.
		window.addEventListener("scroll", stop, { passive: true });
		await stage.slip(signal);
		await sleep(HOLD_MS, signal);

		ink.node.before(paper);
		await animate(paper, { opacity: [0, 1] }, { duration: PAPER_MS, easing: "ease-in-out" }, signal);
		// Hidden by the paper, the page is whole again without having to join.
		stage.node.remove();
		stage = undefined;
		await ink.write(signal);
		await sleep(REST_MS, signal);

		void animate(paper, { opacity: [1, 0] }, { duration: DRY_MS, easing: "ease-in" }, signal).catch(
			() => {},
		);
		await ink.dry(signal);
	} catch (cause) {
		if (!signal.aborted) throw cause;
	} finally {
		document.removeEventListener("keydown", onKeydown);
		window.removeEventListener("resize", stop);
		window.removeEventListener("scroll", stop);
		stage?.node.remove();
		paper.remove();
		ink.node.remove();
	}
}
