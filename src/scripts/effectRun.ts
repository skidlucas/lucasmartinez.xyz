import styles from "../styles/effectRun.css?inline";
import { addStyles } from "./lazyStyles";
import { sleep } from "./timing";

type FiberState =
	| "pending"
	| "running"
	| "failure"
	| "retrying"
	| "success"
	| "interrupted";

interface Plan {
	duration: number;
	failures: number;
}

const COMMAND = "Effect.runFork(Effect.all(projects, { concurrency: 3 }))";
const CONCURRENCY = 3;
const MAX_RETRIES = 3;
const BACKOFF_MS = 350;
const SHAKE_MS = 450;
const INTERRUPT_STAGGER_MS = 90;
const FADE_MS = 320;
const TAGLINE_HOLD_MS = 6000;
const HEADER_OFFSET = 80;

const SVG_NS = "http://www.w3.org/2000/svg";
const CHECK =
	'<svg viewBox="0 0 12 12"><path pathLength="1" d="M2 6.5 4.8 9.3 10 3"/></svg>';
const CROSS =
	'<svg viewBox="0 0 12 12"><path pathLength="1" d="M3 3l6 6M9 3 3 9"/></svg>';

async function type(
	target: HTMLElement,
	text: string,
	pace: number,
	signal?: AbortSignal,
) {
	for (let length = 1; length <= text.length; length++) {
		target.textContent = text.slice(0, length);
		await sleep(pace + Math.random() * pace, signal);
	}
}

function formatDuration(ms: number): string {
	return ms < 1000 ? `${Math.round(ms)}ms` : `${(ms / 1000).toFixed(2)}s`;
}

function el<K extends keyof HTMLElementTagNameMap>(
	tag: K,
	className: string,
	text = "",
): HTMLElementTagNameMap[K] {
	const node = document.createElement(tag);
	node.className = className;
	node.textContent = text;
	return node;
}

function setIcon(icon: HTMLElement, state: FiberState) {
	icon.dataset.s = state;
	icon.innerHTML =
		state === "success" ? CHECK : state === "failure" ? CROSS : "";
}

function createRow(name: string, className: string) {
	const node = el("li", className);
	const icon = el("span", "fx-icon");
	const meta = el("span", "fx-meta");
	// Rewritten every frame while a fiber runs: kept away from screen readers.
	meta.setAttribute("aria-hidden", "true");
	node.append(icon, el("span", "fx-name", name), meta);

	return {
		node,
		set(state: FiberState, text?: string) {
			node.dataset.s = state;
			setIcon(icon, state);
			if (text !== undefined) meta.textContent = text;
		},
		meta(text: string) {
			meta.textContent = text;
		},
	};
}

function createFiber(card: HTMLElement) {
	const name = card.querySelector(".title")?.textContent?.trim() ?? "fiber";
	const row = createRow(name, "fx-row");

	const ring = document.createElementNS(SVG_NS, "svg");
	ring.setAttribute("class", "fx-ring");
	ring.setAttribute("aria-hidden", "true");
	const outline = document.createElementNS(SVG_NS, "rect");
	outline.setAttribute("pathLength", "1");
	outline.setAttribute("x", "0.5");
	outline.setAttribute("y", "0.5");
	ring.append(outline);

	const chip = el("span", "fx-chip");
	chip.setAttribute("aria-hidden", "true");
	const chipIcon = el("span", "fx-icon");
	const chipLabel = el("span", "fx-label");
	chip.append(chipIcon, chipLabel);

	let offset = 1;
	let progress: Animation | undefined;

	const fiber = {
		row,
		state: "pending" as FiberState,
		startedAt: 0,
		fit() {
			outline.setAttribute("width", String(card.offsetWidth - 1));
			outline.setAttribute("height", String(card.offsetHeight - 1));
		},
		set(state: FiberState, label = "") {
			fiber.state = state;
			card.dataset.fx = state;
			setIcon(chipIcon, state);
			chipLabel.textContent = state === "retrying" ? label : "";
			row.set(state, state === "failure" ? "failed" : label);
		},
		/** Moves the outline drawn around the card to `to` (1 = nothing drawn, 0 = full turn). */
		trace(to: number, ms: number) {
			progress?.cancel();
			progress = undefined;
			if (ms > 0) {
				progress = outline.animate(
					{ strokeDashoffset: [offset, to] },
					{ duration: ms, easing: "linear", fill: "forwards" },
				);
			} else {
				outline.style.strokeDashoffset = String(to);
			}
			offset = to;
		},
		freeze() {
			progress?.pause();
		},
		fade() {
			card.dataset.fx = "done";
		},
		dispose() {
			progress?.cancel();
			ring.remove();
			chip.remove();
			delete card.dataset.fx;
		},
	};

	card.append(ring, chip);
	fiber.fit();
	fiber.set("pending");
	return fiber;
}

type Fiber = ReturnType<typeof createFiber>;

function createPanel(onStop: () => void) {
	const node = el("aside", "fx-panel");
	node.setAttribute("aria-label", "effect trace");

	const command = el("span", "fx-typed");
	const commandLine = el("p", "fx-cmd", "$ ");
	commandLine.append(command);

	const rows = el("ul", "fx-rows");
	const root = createRow("lucas.projects", "fx-row fx-root");
	root.set("pending");
	rows.append(root.node);

	const exit = el("span", "fx-exit");
	const stop = el("button", "fx-stop", "esc · interrupt");
	stop.type = "button";
	stop.addEventListener("click", onStop);
	const foot = el("div", "fx-foot");
	foot.append(exit, stop);

	node.append(commandLine, rows, foot);
	return { node, command, rows, root, exit, stop };
}

function scrollToProjects(reduced: boolean) {
	const section = document.getElementById("projects");
	if (!section) return;
	const { top, bottom } = section.getBoundingClientRect();
	if (top >= HEADER_OFFSET && bottom <= window.innerHeight) return;
	window.scrollTo({
		top: top + window.scrollY - HEADER_OFFSET,
		behavior: reduced ? "auto" : "smooth",
	});
}

function plan(count: number): Plan[] {
	const flaky = Math.floor(Math.random() * count);
	return Array.from({ length: count }, (_, index) => ({
		duration: 650 + Math.random() * 850,
		failures: index === flaky ? MAX_RETRIES - 1 : 0,
	}));
}

async function runFiber(fiber: Fiber, { duration, failures }: Plan, signal: AbortSignal) {
	fiber.startedAt = performance.now();

	for (let attempt = 1; attempt <= failures; attempt++) {
		const reached = 0.3 + Math.random() * 0.4;
		fiber.set("running");
		fiber.trace(1 - reached, duration * reached);
		await sleep(duration * reached, signal);

		fiber.set("failure");
		await sleep(SHAKE_MS, signal);

		const delay = BACKOFF_MS * 2 ** (attempt - 1);
		fiber.set("retrying", `retry ${attempt}/${MAX_RETRIES}`);
		fiber.trace(1, delay);
		await sleep(delay, signal);
	}

	fiber.set("running");
	fiber.trace(0, duration);
	await sleep(duration, signal);
	fiber.set("success", formatDuration(performance.now() - fiber.startedAt));
}

async function runAll(fibers: Fiber[], plans: Plan[], signal: AbortSignal) {
	const queue = fibers.map((fiber, index) => ({ fiber, plan: plans[index] }));
	const worker = async () => {
		for (let job = queue.shift(); job; job = queue.shift()) {
			await runFiber(job.fiber, job.plan, signal);
		}
	};
	await Promise.allSettled(Array.from({ length: CONCURRENCY }, worker));
	signal.throwIfAborted();
}

function startTicker(fibers: Fiber[], root: ReturnType<typeof createRow>) {
	const startedAt = performance.now();
	let frame = requestAnimationFrame(function tick(now) {
		root.meta(formatDuration(now - startedAt));
		for (const fiber of fibers) {
			if (fiber.state === "running") {
				fiber.row.meta(formatDuration(now - fiber.startedAt));
			}
		}
		frame = requestAnimationFrame(tick);
	});
	return () => {
		cancelAnimationFrame(frame);
		return performance.now() - startedAt;
	};
}

let taglineBusy = false;

/** Borrows the hero tagline to print the exit value, then types the tagline back. Aborting puts it back at once. */
async function announceOnTagline(text: string, reduced: boolean, signal: AbortSignal) {
	const target = document.querySelector<HTMLElement>("[data-typed]");
	const original = target?.dataset.typed;
	// The hero types its tagline on a timer chain: writing before it is done would be overwritten.
	if (!target || !original || taglineBusy || target.textContent !== original) {
		return;
	}

	taglineBusy = true;
	try {
		if (reduced) {
			target.textContent = text;
			await sleep(TAGLINE_HOLD_MS, signal);
		} else {
			await type(target, text, 45, signal);
			await sleep(TAGLINE_HOLD_MS, signal);
			await type(target, original, 25, signal);
		}
	} catch (cause) {
		if (!signal.aborted) throw cause;
	} finally {
		target.textContent = original;
		taglineBusy = false;
	}
}

export async function runEffect(): Promise<void> {
	const cards = Array.from(
		document.querySelectorAll<HTMLElement>("#projects .project-card"),
	);
	if (cards.length === 0) return;
	addStyles("effect-run-styles", styles);

	const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	const work = new AbortController();
	const linger = new AbortController();
	let settled = false;
	const stop = () => (settled ? linger : work).abort();

	const panel = createPanel(stop);
	const fibers = cards.map(createFiber);
	panel.rows.append(...fibers.map((fiber) => fiber.row.node));
	const plans = plan(fibers.length);

	const onKeydown = (event: KeyboardEvent) => {
		if (event.key === "Escape") stop();
	};
	const onResize = () => fibers.forEach((fiber) => fiber.fit());
	document.addEventListener("keydown", onKeydown);
	window.addEventListener("resize", onResize);
	document.body.append(panel.node);
	scrollToProjects(reduced);

	let stopTicker: (() => number) | undefined;
	let announcing: Promise<void> | undefined;
	try {
		let exit: string;
		try {
			if (reduced) {
				panel.command.textContent = COMMAND;
				fibers.forEach((fiber, index) => {
					fiber.trace(0, 0);
					fiber.set("success", formatDuration(plans[index].duration));
				});
				panel.root.set("success");
			} else {
				await type(panel.command, COMMAND, 14, work.signal);
				panel.root.set("running");
				stopTicker = startTicker(fibers, panel.root);
				await runAll(fibers, plans, work.signal);
				panel.root.set("success", formatDuration(stopTicker()));
			}
			exit = "→ Exit.Success";
			announcing = announceOnTagline("Exit.Success", reduced, linger.signal);
		} catch (cause) {
			if (!work.signal.aborted) throw cause;
			stopTicker?.();
			for (const fiber of fibers) {
				if (fiber.state === "pending" || fiber.state === "success") continue;
				fiber.freeze();
				fiber.set("interrupted", "interrupted");
				await sleep(INTERRUPT_STAGGER_MS);
			}
			panel.root.set("interrupted", "interrupted");
			exit = "→ Exit.Failure(Interrupt)";
		}

		settled = true;
		panel.stop.textContent = "esc · close";
		const lingerMs = reduced ? 4000 : work.signal.aborted ? 1800 : 2800;
		try {
			if (reduced) panel.exit.textContent = exit;
			else await type(panel.exit, exit, 22, linger.signal);
			await sleep(lingerMs, linger.signal);
		} catch {
			// Closed early: fall through to the teardown.
		}

		panel.node.classList.add("fx-out");
		fibers.forEach((fiber) => fiber.fade());
		if (!reduced) await sleep(FADE_MS);
	} finally {
		stopTicker?.();
		window.removeEventListener("resize", onResize);
		fibers.forEach((fiber) => fiber.dispose());
		panel.node.remove();
		// The tagline outlasts the panel. The egg only ends once it is back, and esc still restores it.
		await announcing;
		document.removeEventListener("keydown", onKeydown);
	}
}
