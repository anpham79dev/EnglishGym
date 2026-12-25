# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

EnglishGym is a single-user static web app for practising English speaking: 15 topics over 12 weeks (4 Jan to 28 Mar 2027), three sessions per topic. No server, no login, no build step; all data lives in IndexedDB on the device. UI text and code comments are in Vietnamese; file names, identifiers, data keys and CSS classes are in English. The earlier Nuxt app is in git history (last commit with it: `c3f8c75`).

## Commands

```sh
npx serve -l tcp://localhost:3000    # run locally; never open index.html directly, never bind to the LAN (.env may sit in this folder)
node --test tests/core.test.js             # logic tests
cd tools/crawler && npm test             # crawler tests (npm install once)
```

Node 24+. Deploy as a plain static site (Vercel: framework "Other", no build command). Recording on a phone needs HTTPS.

## Architecture

The file map, data rules and quiz-crawling steps are in `README.md`. Key points:

- `js/core.js` is pure logic and the only file with unit tests; put new rules there. `js/app.js` is the single Alpine component (state and actions), `index.html` holds all screens and overlays, `js/store.js` wraps IndexedDB.
- A session is a chain of overlays: `startSession()` opens a step, `finishStep()` marks it done and opens the next, `finished` closes it. Each step has one title, one hint and one main button; finished steps of the day live in localStorage (`stepsDone`), not in backups.
- Topic status, pass date and streak are derived from `takes` records, never stored.
- Removing a take or question sets `discarded`; nothing is deleted, so importing an old backup can't revive it.
- The app never calls an AI. The user shares the recording to the Gemini app and pastes the answer back; `parseFeedback` in `js/core.js` parses it and nothing is saved if a section is missing.
- `navigator.share()` must run inside the tap, with no `await` before it.
- New web files go into the list in `sw.js`, and the cache number there goes up.

## UI

- Every topic is a poster: a colour class `tone0` to `tone4` plus an illustration `#poster-1` to `#poster-15` in `assets/posters.svg` (`#poster-rest` rest days, `#poster-gate` checkpoints). `.poster` remaps the theme tokens to that poster's colours, so components inside it need no special styles. `topicTone()` in `js/app.js` picks the colour; its order keeps neighbours different in both the 2- and 5-column walls.
- Dela Gothic One for headings, Lexend for everything else.
- Lucide icons from `assets/icons.svg` only: no emoji or symbol characters as icons. Icon-only buttons need `aria-label`; touch targets are at least 44px.
- Use `ask()` instead of `confirm()` and `notify()` for toasts.
- Check changes at 360px and 1280px, in light and dark.
