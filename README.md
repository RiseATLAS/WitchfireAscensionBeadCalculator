# Witchfire Ascension Bead Calculator

A compact Witchfire rosary bead planner for checking bead requirements and assigning a limited pool of ascension points.

## Features

- Starting class presets plus custom starting attributes.
- Current level entry that derives available ascension points from the selected starting level.
- Manual point allocation across Flesh, Blood, Mind, Witchery, Arsenal, and Faith.
- Target bead selection with one-click autofill for the minimum required stat targets.
- Bead filters for text, type, required attribute, found-in location, and current status.
- Local saving for planner settings, selected beads, assignments, and filters.
- Embedded Witchfire Wiki data with source attribution and last-checked metadata.

## Scripts

```bash
npm install
npm run dev
npm run test
npm run build
```

## Downloadable runner

Download the repository from GitHub and run:

```text
release/WitchfireAscensionBeadCalculator.cmd
```

The runner builds the app on first launch if needed, starts a small local server, and opens the app in your default browser. Node.js with npm is required for the first build.

The planner treats one level above the starting level as one assignable ascension point. It does not estimate Witchfire currency cost.
