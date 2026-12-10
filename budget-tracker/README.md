# Ledger

A small personal budget tracker. Plain HTML, CSS and JavaScript, no build step, no dependencies.

## Run it

Open `index.html` in any browser. That's it.

## What it does

- Log income and expenses with a date, category and optional note
- Pick a month to see totals: money in, money out, what's left
- Set a monthly limit per category; the bar turns amber near the limit and red once you pass it
- Export the current month to CSV
- Everything is stored in your browser (localStorage), so data stays on your device

## Files

- `index.html` – page structure
- `style.css` – look and feel
- `app.js` – all the logic

## Tweaking

- Categories: edit the `CATEGORIES` array at the top of `app.js`
- Currency: change `"INR"` / `"en-IN"` in the `Intl.NumberFormat` call
- Colours: the variables at the top of `style.css`
