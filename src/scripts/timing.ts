/** Resolves after `ms`, or rejects with the signal's reason as soon as it aborts. */
export function sleep(ms: number, signal?: AbortSignal): Promise<void> {
	return new Promise((resolve, reject) => {
		if (signal?.aborted) {
			reject(signal.reason);
			return;
		}
		const onAbort = () => {
			clearTimeout(timer);
			reject(signal?.reason);
		};
		const timer = setTimeout(() => {
			signal?.removeEventListener("abort", onAbort);
			resolve();
		}, ms);
		signal?.addEventListener("abort", onAbort, { once: true });
	});
}

/** Plays a Web Animation that keeps its last frame; aborting cancels it and rejects. */
export function animate(
	target: Element,
	keyframes: PropertyIndexedKeyframes,
	options: KeyframeAnimationOptions,
	signal: AbortSignal,
): Promise<unknown> {
	const animation = target.animate(keyframes, { fill: "forwards", ...options });
	signal.addEventListener("abort", () => animation.cancel(), { once: true });
	return animation.finished;
}
