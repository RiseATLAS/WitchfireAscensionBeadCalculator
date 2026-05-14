# Witchfire Ascension Bead Calculator

A compact Witchfire rosary bead planner for checking bead requirements and assigning a limited pool of ascension points.

## Features

- Starting class presets plus custom starting attributes.
- Manual ascension point allocation across Flesh, Blood, Mind, Witchery, Arsenal, and Faith.
- Target bead selection with one-click autofill for the minimum required stat targets.
- Bead filters for text, type, required attribute, found-in location, and current status.
- Embedded Witchfire Wiki data with source attribution and last-checked metadata.

## Scripts

```bash
npm install
npm run dev
npm run test
npm run build
```

## Downloadable runner

The `release` folder is committed as a portable Windows build. Download the whole folder from GitHub and run:

```text
release/WitchfireAscensionBeadCalculator.cmd
```

The runner starts a small local server and opens the bundled app in your default browser.

The planner treats one ascension point as one added attribute level. It does not estimate Witchfire currency cost.
