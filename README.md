# BIOL 40C station lookup

Personal open-notes search for the BIOL 40C lab final. Type what you see at a station (a structure, a term, a test) and get the matching cheat-sheet block, worksheet question with its answer, glossary entry, picture and practice task.

- Plain keyword search: stemming, a synonym list, prefix and typo matching. No AI, no network calls.
- Works offline after the first visit (`sw.js` caches every file). Install it from Safari with Share → Add to Home Screen, or from Edge/Chrome with Install app.
- Content: `binder.html` (worksheets with handwritten answers, cheat sheet, glossary; figures in `figs/`), plus the practice stations (`stations.js`), multiple-choice bank (`questions.js`, `labs.js`) and images (`img/`, credits in `CREDITS.md`).
- After changing or adding files, update the list and bump `VERSION` in `sw.js`.
- Checks: `tests/lookup-check.html` (top results for sample queries), `tests/lookup-ui.html` (clicks through the main flows), `tests/sw-check.html` (offline cache), `tests/frame.html` (phone-width view).
