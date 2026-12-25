# Little House Flower: website

This repo is the **customer-facing website** only. GitHub Pages publishes the root of `main`:

- Website: https://mpc0367.github.io/Little-House-Flower/

The **Studio** (the staff app) and the **back-end source** live in their own repo since 14 October 2026:

- Studio: https://mpc0367.github.io/little-house-flower-studio/
- Repo: https://github.com/MPC0367/little-house-flower-studio

The old Studio address, `/Little-House-Flower/studio/`, forwards to the new one (`studio/index.html`).

This is a client demonstration and is kept out of search engines. Since the December 2026 redesign the website talks to no back end: see "Where an order goes".

## What is here

- The deployable website files at the root: `index.html`, `storefront.js`, the stylesheets, `img/`, `media/` and `shared/`.
- `pages-access.js`: the hand-kept loader. It also removes the old service worker from returning visitors' browsers. `pages-sw.js` is that old worker; the website no longer uses it. Neither is generated.

The website files are **generated** from the back-end repo (`hosted-backend/public/`) by its `scripts/build-github-pages.mjs`, which writes into this folder when the two repos sit side by side. Do not edit generated files here by hand. Change them in the back-end repo and rebuild.

## The opening

A butterfly flies in and brings the shop's own logo to life (`opening.js`, with its pictures in `media/opening/`). It plays in full on the first visit to the home page and in short on later ones, never on other pages, and never with "reduce motion" set. Skip, any key, a tap or a scroll leaves it at once. If its pictures are late, or the device cannot keep up, the page simply opens. The earlier film is kept in `media/` for the Studio.

## Where an order goes

Nowhere by itself. The bag and the order stay on the customer's device, and the last step opens LINE with the whole order already typed in. The website sends nothing to a server. When SPINE has a place for orders, the contract for it is `O2/_share/lhf-spine/CONTRACT.md`.

## Checks

`npm run preview` serves this folder at `http://127.0.0.1:5590/Little-House-Flower/`. It needs no back end. The checks live in the back-end repo: `tests/shop.mjs`, `tests/order.mjs`, `tests/pages.mjs` and `tests/opening.mjs`.

## Publishing

GitHub Pages publishes the root of `main`. Test locally first; publish only with the owner's authorization. Deploy back-end changes before the matching website update. Never commit a password, environment file, customer export or database.

The previous Apps Script configuration in `sheet.json` and `google/Code.gs` is preserved without changes. This demo never reads or sends orders to that configuration. The earlier production notes are in `docs/legacy-production.md`.
