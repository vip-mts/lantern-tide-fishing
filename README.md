# Lantern Tide — A Fisher’s Day

![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)
![rank](https://make.fun/badge/best-fishing-game-20261213-1200/vip-mts/lantern-tide-fishing/rank.svg)
![reward](https://make.fun/badge/best-fishing-game-20261213-1200/vip-mts/lantern-tide-fishing/reward.svg)

A complete fishing game that runs in a desktop browser from static files,
with no network requests. Built for the make.fun bounty
[Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200).

Fourteen casts from dawn to dusk, three waters, twelve original species —
and one fish that carries its own light into the deepest hour.

![Reeling in a Lantern Trout at dusk](screenshots/1-reeling.jpg)

## The day

- **Three waters that matter**: the Reed Shallows bite fast and small, the
  Lantern Pier holds trout and bream, and the Deep Channel is slow, cold
  and heavy. Keys 1/2/3 or click to move.
- **Four hours of light**: dawn, morning, afternoon and dusk change the
  sky, the lanterns and which fish are feeding. The Lanternfish only rises
  in the last hour, deep.
- **A cast you aim**: hold SPACE (or the mouse) to charge, release to
  throw. Where the bait settles — shallows, mid-water, cold, deep floor —
  decides what finds it, and the meter tells you before you let go.
- **A bite you read**: nibbles telegraph interest, a shadow circles closer
  under the bobber, and the real bite dips it hard. Strike early and you
  spook the fish; strike late and it spits the hook.
- **A fight you play**: hold to reel, but tension climbs fastest when the
  fish surges. Ease off and let it run, or the line snaps and the lure is
  gone. Every species fights at its own weight.
- **A day that adds up**: every catch is counted, weighed and priced on its
  card, entered in the log book (L) beside a species checklist, and the
  takings buy gear in the tackle shop (B) — rods that cast deeper, line
  that forgives tension, lures that call rarer fish.
- **Goals for the day**: first fish, five fish, a 3 kg heavyweight, a rare
  catch, 150 coins, five species — each worth a small bonus.

![The bite in the Reed Shallows](screenshots/2-bite.jpg)
![An Empress Koi, counted and priced](screenshots/3-caught.jpg)
![The day’s log](screenshots/4-log.jpg)

## Controls

- **SPACE / mouse hold**: charge the cast, release to throw; strike on the
  bite; hold to reel, release to ease the line
- **1 / 2 / 3**: Reed Shallows · Lantern Pier · Deep Channel
- **L** log book · **B** tackle shop · **M** sound · **R** new day

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

Everything is drawn and sounded in code — canvas painting and WebAudio
synthesis, no image or audio files, no libraries, no network.

## Layout

- `game/index.html` — the page; `game/src/` holds one job per file:
  `species.js` (the twelve fish and the bite table), `world.js` (spots,
  hours, gear, goals), `art.js` (painting the lake and the fish),
  `audio.js` (synthesised sound), `main.js` (the day, the fight, the UI),
  `shots.js` (screenshot staging)
- `main.ts` — hands the game in, writing the dossier with the kit's
  vendored `vendor/makefun-game.ts`
- `screenshots/` — real renders of the game's own code

MIT licensed.
