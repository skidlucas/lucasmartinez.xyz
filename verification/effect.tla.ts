// Model of runEffect, runAll and runFiber in src/scripts/effectRun.ts: the project cards (7, as in
// the `projects` list of src/data/profile.ts) run as fibers on CONCURRENCY workers, one card fails
// twice before it succeeds (plan), and esc or the stop button can interrupt at any point (stop).
// Change it along with those functions, and CARDS with the number of projects.
//
// One action is one browser task with its microtasks. When a fiber's last sleep resolves, its worker
// takes the next job in the same microtask chain, so that is one step. An abort rejects every
// pending sleep synchronously, so all workers stop within the esc task.

type FiberState = "pending" | "running" | "failure" | "retrying" | "success" | "interrupted";
type Stage = "typing" | "running" | "interrupting" | "linger" | "fading" | "done";
type Card = 0 | 1 | 2 | 3 | 4 | 5 | 6;

const CARDS = 7;
const CONCURRENCY = 3;

let reduced!: boolean; // prefers-reduced-motion, either value
let flaky!: Card; // plan(): the card that fails MAX_RETRIES - 1 = 2 times, any of them

let fx: FiberState[] = ["pending", "pending", "pending", "pending", "pending", "pending", "pending"];
let attempt = [0, 0, 0, 0, 0, 0, 0];
let isFinal = [false, false, false, false, false, false, false];
let next = 0; // head of runAll's queue
let workers = 0; // workers still in their loop
let root: "pending" | "running" | "success" | "interrupted" = "pending";
let stage: Stage = "typing";
let cursor = 0; // fiber the interrupt loop of runEffect's catch looks at next
let workAborted = false;
let lingerAborted = false;
let settled = false;

const failures = (card: number) => (card === flaky ? 2 : 0);

// runFiber, up to its first sleep
const startFiber = (card: number) => {
  attempt[card] = failures(card) > 0 ? 1 : 0;
  isFinal[card] = failures(card) === 0;
  fx[card] = "running";
};

// Interrupt loop of runEffect's catch, from `cursor` on: marks the next fiber to interrupt and stops at
// its `await sleep(INTERRUPT_STAGGER_MS)`, or ends the loop and settles.
const interruptFrom = (from: number) => {
  let card = from;
  while (card < CARDS && (fx[card] === "pending" || fx[card] === "success")) card++;
  if (card < CARDS) {
    fx[card] = "interrupted";
    cursor = card + 1;
    stage = "interrupting";
    return;
  }
  root = "interrupted";
  settled = true;
  stage = "linger";
};

/** @fair The command is typed, or the reduced-motion branch runs. */
export const commandTyped = () => {
  if (stage !== "typing" || workAborted) return;
  if (reduced) {
    for (let card = 0; card < CARDS; card++) fx[card] = "success";
    root = "success";
    settled = true;
    stage = "linger";
    return;
  }
  root = "running";
  // runAll: Array.from({ length: CONCURRENCY }, worker), each worker takes a job
  workers = 0;
  for (let w = 0; w < CONCURRENCY; w++) {
    if (next < CARDS) {
      startFiber(next);
      next++;
      workers++;
    }
  }
  stage = "running";
};

/** @fair The sleep of one active fiber resolves. */
export const fiberTimer = (card: Card) => {
  if (stage !== "running") return;
  const state = fx[card];
  if (state === "running" && !isFinal[card]) {
    fx[card] = "failure";
  } else if (state === "failure") {
    fx[card] = "retrying";
  } else if (state === "retrying") {
    if (attempt[card] < failures(card)) attempt[card] = attempt[card] + 1;
    else isFinal[card] = true;
    fx[card] = "running";
  } else if (state === "running" && isFinal[card]) {
    fx[card] = "success";
    // The worker loop takes the next job
    if (next < CARDS) {
      startFiber(next);
      next++;
    } else {
      workers--;
      if (workers === 0) {
        // allSettled resolves, runAll returns, the root shows success and the run settles
        root = "success";
        settled = true;
        stage = "linger";
      }
    }
  }
};

/** Esc or the stop button: stop() aborts `work` before the run settles and `linger` after. */
export const pressEscape = () => {
  if (stage === "done") return;
  if (!settled) {
    if (workAborted) return;
    if (stage === "typing" && reduced) return; // the reduced branch has no await before it settles
    workAborted = true;
    workers = 0;
    interruptFrom(0); // runEffect's catch
    return;
  }
  if (lingerAborted) return;
  lingerAborted = true;
  if (stage === "linger") stage = "fading";
};

/** @fair The stagger between two interrupted fibers ends. */
export const staggerEnds = () => {
  if (stage !== "interrupting") return;
  interruptFrom(cursor);
};

/** @fair The exit line is typed and the linger delay ends. */
export const lingerEnds = () => {
  if (stage !== "linger") return;
  stage = "fading";
};

/** @fair The fade ends and the finally tears everything down. */
export const fadeEnds = () => {
  if (stage !== "fading") return;
  stage = "done";
};

// ---- Properties ----

const isActive = (state: FiberState) => state === "running" || state === "failure" || state === "retrying";

/** Never more than CONCURRENCY fibers active at once. */
export const atMostThreeActive = () => fx.filter(isActive).length <= CONCURRENCY;

/** Once the run has settled, no fiber is left looking active. */
export const noLiveFiberOnceSettled = () => !settled || fx.filter(isActive).length === 0;

/** The root shows success only when every fiber succeeded. */
export const rootSuccessMeansAllSucceeded = () => root !== "success" || fx.every((state) => state === "success");

/** The root shows interrupted only after an abort. */
export const rootInterruptedMeansAborted = () => root !== "interrupted" || workAborted;

/** The flaky card shows "retry n/3" with n at most 2. */
export const retryLabelInRange = () => attempt.every((n) => n <= 2);

const isDone = () => stage === "done";

/** @eventually The panel always goes away, interrupted or not. */
export const panelGoesAway = () => isDone();
