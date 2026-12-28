# Taking part

London Phone Snatcher is a game by Andrew Jude Rajanathan, built on Boris Bikes. Pull requests are welcome, and so is plain feedback.

## Feedback without code

[Open the feedback form](../../issues/new/choose): what was fun, what felt unfair, what broke and what you played on. There are forms for bugs and for ideas too.

## Changing the game

1. `npm install`, then `npm run dev`. See the [README](README.md) for how to find your way around. The phone game is in `src/snatch/`; `docs/` says how each part of the city works.
2. Before you open a pull request, run the game checks in the [README](README.md) (they need Chrome or Chromium, but no graphics card) and `npm test` in `world/` if you touched it.
3. If you changed how the game plays, say what you played to check it, on a phone if you can. If you changed the city, run the suites of `tools/test.mjs` that cover it and say which. They need a real graphics card, so the automatic checks do not run them.
4. If it can be seen, add a picture.

The automatic checks build the game, check its map, see that it starts, test the shared London and build the Docker image. The built site is attached to each run, to download and try.

## Licence

What you contribute is published under the [MIT licence](LICENSE), like the rest of the code.

## Things made by others

Only add models, pictures, sounds or data that are CC0 or CC BY 4.0, and add their credit in the same pull request (`src/credits/`, `src/credits.js`). No logos or brand names on models. No commercial music: the soundtrack is written as notes in `src/snatch/music.js`.

## Real people

Nobody real appears in the game. Do not add a real person's name, face, account or catchphrase without their consent, however well known they are.

## Keep private things out

No passwords, keys, `.env` files, or paths and addresses from your own computer. Settings come from environment variables: `SITE_URL` and `WORLD_URL` when building.
