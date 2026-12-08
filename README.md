# Petit Planet Buddy

A free overlay companion for **Petit Planet** on Windows. English · 한국어 · 简体中文 · 日本語.

**[Download](https://github.com/HCOMP3591/petit-planet-buddy/releases/latest)** · **[Website](https://hcomp3591.github.io/petit-planet-buddy/)**

- **Today**: daily list that clears at the server reset (06:00 server time), your own to-dos, timers, what's out right now, birthdays in the next two weeks.
- **Field guide**: 139 fish and 96 bugs with place, region, time of day, season, weather and sell price. Filter to what's out now, hide what you've caught.
- **Cooking**: tap the ingredients you have and see what you can cook (or what's one ingredient short). 153 recipes, a learned-recipe tracker and a shopping list that adds ingredients up.
- **Neighbors**: 18 neighbors with birthdays, favorite gifts, likes and dislikes, bond level (1–8) with the next unlock, and daily chat and gift checks.
- **Server clock**: Asia, America, Europe and TW/HK/MO. Reset, day/night and birthdays all follow the server you pick.

It's a separate window. It never reads game memory and never sends input to the game.

## Use it

1. Download `PetitPlanetBuddy.exe` and run it. There's nothing to install.
2. Play in windowed or borderless mode so the overlay can sit on top.
3. Pick your server in **Settings**.

| Key | Action |
| --- | --- |
| F8 | Show / hide |
| F10 | Click-through on / off |

The exe isn't code-signed, so Windows may warn on first run: choose **More info → Run anyway**.

## Data

Game data comes from community sources and is cross-checked. Every entry records how many sources agree. In the app, entries backed by only one source say **1 source**, and entries where sources disagree say **Sources differ**.

Sources: [petitplanetwiki.net](https://petitplanetwiki.net), [Game Rant](https://gamerant.com), [petitplanet.guide](https://petitplanet.guide), [petitplanet.tools](https://petitplanet.tools), [petitplanet.life](https://petitplanet.life), [petitplanets.wiki](https://petitplanets.wiki), [games.gg](https://games.gg), [game-m.ru](https://game-m.ru), [petitplanetcalc.com](https://petitplanetcalc.com), [GameWith (KR)](https://gamewith.net), [petitplanet-korea.kr](https://petitplanet-korea.kr).

Korean names are used where a source gives one. Everything else falls back to English. No game art is included.

The app downloads data updates from GitHub Pages on start and falls back to the bundled copy when offline. To fix an entry, edit the JSON under `data/` and open a pull request. `npm run validate-data` checks it.

## Develop

```
npm install
npm start          # run the overlay
npm test           # unit tests
npm run e2e        # drives the real app (Linux/CI, needs xvfb)
npm run dist       # build dist/PetitPlanetBuddy.exe
```

`scripts/build-i18n.js` generates `data/i18n/*.json` from one table. `scripts/build-data.js` rebuilds the data files from raw research tables, which are kept out of the repo.

## License

MIT. Fan-made and unofficial. Not affiliated with HoYoverse. Petit Planet and related names belong to their owners.
