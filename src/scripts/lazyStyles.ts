/**
 * Adds a stylesheet to the page once. For styles bundled as a string (`?inline`) inside a lazily
 * loaded script: a plain CSS import would be hoisted by Astro into every page that has the trigger.
 */
export function addStyles(id: string, css: string) {
	if (document.getElementById(id)) return;
	const style = document.createElement("style");
	style.id = id;
	style.textContent = css;
	document.head.append(style);
}
