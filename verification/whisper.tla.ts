// Model of whisper(node, secret) in src/scripts/easterEggs.ts, on the `effect` pill
// whose secret is "yield*". The pointer can enter and leave at any time, including mid-rewrite.
// Property: once the rewrite timer has stopped, the pill reads the secret while hovered and its
// original word otherwise. Change it along with whisper.

const original = "effect";
const secret = "yield*";

let reduced!: boolean; // prefers-reduced-motion, either value
let text = original; // node.textContent
let hovered = false;
let timerOn = false;
let from = "";
let to = "";
let written = 0;
let steps = 0;

// whisper's write(to)
const write = (target: string) => {
  timerOn = false; // clearInterval(timer)
  if (reduced) {
    text = target;
    return;
  }
  from = text;
  to = target;
  steps = Math.max(from.length, target.length);
  written = 0;
  timerOn = true;
};

export const pointerEnter = () => {
  if (hovered) return;
  hovered = true;
  write(secret);
};

export const pointerLeave = () => {
  if (!hovered) return;
  hovered = false;
  write(original);
};

/** @fair One tick of the interval. */
export const tick = () => {
  if (!timerOn) return;
  written++;
  text = to.slice(0, written) + from.slice(written);
  if (written >= steps) {
    timerOn = false;
    from = "";
    to = "";
    written = 0;
    steps = 0;
  }
};

/** At rest, the pill shows the right word. */
export const restsOnTheRightWord = () => timerOn || text === (hovered ? secret : original);
