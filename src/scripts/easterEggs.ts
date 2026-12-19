// Helpers for the easter egg triggers in src/components/EasterEggs.astro.

/** Calls `run` each time `word` is typed anywhere on the page, with no modifier key held. */
export function onTypedWord(word: string, run: () => void) {
	let typed = "";
	document.addEventListener("keydown", (event) => {
		// Shift only changes the case of the next letter, which is lowered below.
		if (event.key === "Shift") return;
		if (event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) {
			typed = "";
			return;
		}
		typed = (typed + event.key.toLowerCase()).slice(-word.length);
		if (typed === word) {
			typed = "";
			run();
		}
	});
}

const WHISPER_STEP_MS = 40;

/**
 * The hint of an easter egg: while the pointer is over `node`, its text is overwritten letter by
 * letter with `secret`, and written back when the pointer leaves.
 */
export function whisper(node: HTMLElement, secret: string) {
	const original = node.textContent?.trim() ?? "";
	let timer: ReturnType<typeof setInterval> | undefined;

	const write = (to: string) => {
		clearInterval(timer);
		const from = node.textContent?.trim() ?? "";
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			node.textContent = to;
			return;
		}
		const steps = Math.max(from.length, to.length);
		let written = 0;
		timer = setInterval(() => {
			written++;
			node.textContent = to.slice(0, written) + from.slice(written);
			if (written >= steps) clearInterval(timer);
		}, WHISPER_STEP_MS);
	};

	node.addEventListener("pointerenter", () => write(secret));
	node.addEventListener("pointerleave", () => write(original));
}

let playing = false;

/** Plays one easter egg at a time: a trigger that fires while another one plays is dropped. */
export async function playExclusive(play: () => Promise<void>) {
	if (playing) return;
	playing = true;
	try {
		await play();
	} finally {
		playing = false;
	}
}
