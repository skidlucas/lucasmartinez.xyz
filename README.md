# lucasmartinez.xyz

my personal cv site. minimalist design, built with astro.

## stack

- astro
- typescript
- vanilla css
- bun
- deployed on cloudflare workers (static assets)

## dev

```sh
bun install
bun dev
bun run check   # typecheck
bun run build   # production build
bun run verify  # model check the easter eggs (see below)
```

## verification

the easter eggs are small state machines driven by timers, key presses and `esc`. `verification/` holds a
[tla-ts](https://tla-ts.com) model of each one: the code's logic copied into a `*.tla.ts` file, plus the
rules it must keep, written as exported functions. `bun run verify` explores every reachable state and
prints the steps that lead to a broken rule.

| model | covers | rules |
| --- | --- | --- |
| `eggs.tla.ts` | `playExclusive`, the triggers, the theme toggle, eclipse, sword cut, effect run (coarse) | one egg at a time, nothing left on the page after an egg, saved theme = shown theme, the eclipse ends dark, every egg ends |
| `effect.tla.ts` | `runEffect` / `runAll` / `runFiber` | at most 3 fibers running, none left running once settled, root success only if all succeeded, the panel always goes away |
| `typedWord.tla.ts` | `onTypedWord` | the egg starts exactly when the word is typed, with or without shift |
| `whisper.tla.ts` | `whisper` | at rest, the pill shows the secret while hovered and its word otherwise |

the browser code can't be checked directly (it needs the dom, css imports and real timers), so the models
are copies: **change the model along with the function it names**. each action of a model is one browser
task (an event handler or a timer callback), because nothing else runs in between. `effect.tla.ts` has
one fiber per project: update `CARDS` when a project is added or removed.

a passing run only covers the rules written in the model and the values it tries. to add a rule, export
a function that returns `true` in every good state, then check that it can fail: break the code in the
model on purpose and the run must report it. the [docs](https://tla-ts.com/llms.txt) cover the tags
(`@fair`, `@eventually`, `@leadsTo`…) and how to read a failure. not modelled: drag and swipe geometry,
the hero typing, the header.

## i18n

- `/` - english
- `/fr/` - french
- `/kr/` - easter egg (noindex)
