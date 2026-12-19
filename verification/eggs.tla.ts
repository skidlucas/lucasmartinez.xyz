// Model of how the home page easter eggs share the page. It copies the logic of:
//   src/scripts/easterEggs.ts        playExclusive
//   src/components/EasterEggs.astro  the triggers and onQuickClicks
//   src/scripts/themePreference.ts   handleToggleClick
//   src/scripts/eclipse.ts           eclipse
//   src/scripts/swordCut.ts          swordCut
//   src/scripts/effectRun.ts         runEffect and announceOnTagline, reduced to "plays, borrows the
//                                    tagline, ends" (effect.tla.ts checks the run itself)
// Change it along with those functions.
//
// One action is one browser task (an event handler or a timer callback) with the microtasks it
// triggers, since no other event can run in between. Timers and module loads are @fair, user input
// is not. Time is abstracted: every click counts as quick until `clicksExpire` runs.

type Egg = "none" | "effect" | "eclipse" | "cut";
type Phase =
  | "idle"
  | "importing"
  // eclipse
  | "dusk"
  | "night"
  | "still"
  // sword cut
  | "drawing"
  | "pause"
  | "slipping"
  | "hold"
  | "paperIn"
  | "writing"
  | "rest"
  | "drying"
  // effect run
  | "running"
  | "lingering"
  | "afterglow";

// Page state
let theme!: "light" | "dark"; // <html data-theme>, either value at load
let stored: "light" | "dark" | null = null; // localStorage "theme"
let reduced!: boolean; // prefers-reduced-motion, either value
let toggleClicks = 0; // onQuickClicks counter of the toggle

// playExclusive
let playing = false;
let egg: Egg = "none";
let phase: Phase = "idle";

// What an egg puts on the page
let sky = false; // eclipse .ec-sky
let ink = false; // sword cut .cut-ink
let stage = false; // sword cut .cut-stage
let paper = false; // sword cut .cut-paper
let panel = false; // effect run .fx-panel
let taglineBorrowed = false; // the hero tagline shows "Exit.Success"
let escListener = false; // the playing egg's keydown listener
let resizeListener = false; // sword cut
let scrollListener = false; // sword cut, once the stage is up

let eclipseEndedOn: "none" | "light" | "dark" = "none";

// handleToggleClick
const toggleTheme = () => {
  const next = theme === "dark" ? "light" : "dark";
  theme = next;
  stored = next;
};

// eclipse's applyTheme: an untrusted click on the toggle, which the quick-click counter ignores
const applyTheme = (wanted: "light" | "dark") => {
  if (theme !== wanted) toggleTheme();
};

// playExclusive, up to `await play()`
const playExclusive = (which: Egg) => {
  if (playing) return;
  playing = true;
  egg = which;
  phase = "importing";
};

// The egg's finally, then playExclusive's
const finish = () => {
  if (egg === "eclipse") {
    applyTheme("dark");
    escListener = false;
    sky = false;
    eclipseEndedOn = theme;
  } else if (egg === "cut") {
    escListener = false;
    resizeListener = false;
    scrollListener = false;
    stage = false;
    paper = false;
    ink = false;
  } else if (egg === "effect") {
    escListener = false;
    panel = false;
    taglineBorrowed = false; // aborting the linger signal puts the tagline back
  }
  playing = false;
  egg = "none";
  phase = "idle";
};

// ---- User input ----

/** A trusted click on the theme toggle: with the mouse, or Enter/Space once it has focus. */
export const pressToggle = () => {
  toggleTheme();
  toggleClicks = toggleClicks + 1;
  if (toggleClicks < 5) return;
  toggleClicks = 0;
  playExclusive("eclipse");
};

/** More than 2 s pass since the oldest counted click. */
export const clicksExpire = () => {
  toggleClicks = 0;
};

/** Typing "effect" or clicking the effect pill. */
export const triggerEffect = () => {
  playExclusive("effect");
};

/** Typing "musashi", five quick clicks on "reading", or a drag or swipe. */
export const triggerCut = () => {
  playExclusive("cut");
};

/** Escape: the playing egg's keydown listener aborts it. */
export const pressEscape = () => {
  if (!escListener) return;
  finish();
};

/** A resize always stops the sword cut, a scroll once the copies of the page are up. */
export const resize = () => {
  if (!resizeListener) return;
  finish();
};

export const scroll = () => {
  if (!scrollListener) return;
  finish();
};

// ---- Environment ----

/** The dynamic import fails (offline): playExclusive's finally runs. */
export const importFails = () => {
  if (phase !== "importing") return;
  playing = false;
  egg = "none";
  phase = "idle";
};

/** @fair The dynamic import resolves and the egg runs up to its first await. */
export const importLoads = () => {
  if (phase !== "importing") return;
  if (egg === "eclipse") {
    escListener = true;
    if (!reduced) applyTheme("light");
    sky = true;
    if (reduced) {
      applyTheme("dark");
      phase = "still";
    } else {
      phase = "dusk";
    }
  } else if (egg === "cut") {
    escListener = true;
    resizeListener = true;
    ink = true;
    if (reduced) {
      paper = true;
      phase = "still";
    } else {
      phase = "drawing";
    }
  } else {
    escListener = true;
    panel = true;
    phase = "running";
  }
};

/** @fair The pending timer or animation of the playing egg finishes. */
export const timerFires = () => {
  if (!playing || phase === "importing") return;
  if (egg === "eclipse") {
    if (phase === "dusk") {
      applyTheme("dark");
      phase = "night";
    } else {
      finish();
    }
  } else if (egg === "cut") {
    if (phase === "drawing") phase = "pause";
    else if (phase === "pause") {
      stage = true;
      scrollListener = true;
      phase = "slipping";
    } else if (phase === "slipping") phase = "hold";
    else if (phase === "hold") {
      paper = true;
      phase = "paperIn";
    } else if (phase === "paperIn") {
      stage = false;
      phase = "writing";
    } else if (phase === "writing") phase = "rest";
    else if (phase === "rest") phase = "drying";
    else finish();
  } else if (phase === "running") {
    // Every fiber succeeded: announceOnTagline starts, then the panel lingers
    taglineBorrowed = true;
    phase = "lingering";
  } else if (phase === "lingering") {
    // runEffect's finally removes the panel, then waits for the tagline if it is not back yet
    if (!taglineBorrowed) {
      finish();
      return;
    }
    panel = false;
    phase = "afterglow";
  }
};

/** @fair announceOnTagline types the tagline back. */
export const taglineReturns = () => {
  if (!taglineBorrowed) return;
  taglineBorrowed = false;
  if (phase === "afterglow") finish();
};

// ---- Properties ----

/** Only one egg is on the page at a time. */
export const oneEggAtATime = () =>
  (sky ? 1 : 0) + (ink || stage || paper ? 1 : 0) + (panel || taglineBorrowed ? 1 : 0) <= 1;

/** When no egg plays, nothing of an egg is left on the page. */
export const nothingLeftWhenIdle = () =>
  playing ||
  (!sky && !ink && !stage && !paper && !panel && !taglineBorrowed && !escListener && !resizeListener && !scrollListener);

/** The saved theme, when there is one, is the theme on screen. */
export const storageAgrees = () => stored === null || stored === theme;

/** The eclipse always ends on the dark theme. */
export const eclipseEndsDark = () => eclipseEndedOn !== "light";

const idle = () => !playing;

/** @leadsTo idle Every egg ends. */
export const eggStarted = () => playing;
