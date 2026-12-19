// Model of onTypedWord("effect", ...) in src/scripts/easterEggs.ts. Change it along with onTypedWord.
// Keys are KeyboardEvent.key values: a letter typed with Shift held arrives as an upper-case letter,
// preceded by a keydown whose key is "Shift". ctrl/meta/alt are not modelled.
// Property: the egg starts exactly when the letters typed last spell the word, in any case.

type Key = "e" | "f" | "c" | "t" | "E" | "T" | "Shift";

const word = "effect";

// onTypedWord's state
let typed = "";
// Reference state: the letters typed since the last trigger, at most word.length, Shift ignored
let recent = "";
let started = false;
let wordJustTyped = false;

export const keydown = (key: Key) => {
  // Reference
  wordJustTyped = false;
  if (key !== "Shift") {
    recent = (recent + key.toLowerCase()).slice(-word.length);
    if (recent === word) {
      recent = "";
      wordJustTyped = true;
    }
  }

  // onTypedWord's keydown listener
  started = false;
  if (key === "Shift") return;
  if (key.length !== 1) {
    typed = "";
    return;
  }
  typed = (typed + key.toLowerCase()).slice(-word.length);
  if (typed === word) {
    typed = "";
    started = true; // run()
  }
};

export const startsIffWordTyped = () => started === wordJustTyped;
