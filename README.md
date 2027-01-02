# Every Earth

People all over the world are building their cities in 3D with AI, then losing them in a feed or deleting them. Every Earth gives each one a place on a globe, and keeps going until the whole world is built.

**[Open the globe](https://ayggdrasil.github.io/every-earth/)** · [한국어](README.ko.md)

There is not one globe but many. Each numbered Earth is a concept, and the same city can stand on all of them.

| Earth | Concept | What belongs there |
|---|---|---|
| 001 | The real one | The city as it stands today, at true scale |
| 002 | Miniature | Isometric, voxel, diorama |
| 003 | Playground | A real city with a game in it |
| 004 | Neon | The city as its future |
| 005 | Yesterday | The city as it once was, with a slider through the years |
| 006 | Overgrown | People gone, nature back |
| 007 | Captured | Real places scanned with photos or lasers |

## Add a city

Anyone can, in either of two ways.

**By pull request.** Open the city on [the globe](https://ayggdrasil.github.io/every-earth/) and press *Add by pull request*. GitHub opens a file that is already filled in; replace the words in capitals and propose it. GitHub makes the fork for you. By hand, it is one new file, `earths/<earth>/<country>-<city>-<name>.json`. A check says on the file itself what to fix.

**By Threads DM.** No GitHub account? Send the link to [@adhdpo](https://www.threads.com/@adhdpo) with the city and the maker's name.

```json
{
  "title": "Neon Zenith",
  "city": "Hong Kong",
  "country": "HK",
  "lat": 22.3193,
  "lon": 114.1694,
  "by": { "name": "billpwchan", "url": "https://github.com/billpwchan" },
  "play": "https://zenith.billpwchan.art/",
  "source": "https://github.com/billpwchan/neon-zenith",
  "license": "MIT",
  "commit": "the full commit id to keep (optional)",
  "note": { "en": "One line about it.", "ko": "한 줄 소개." },
  "added": "2027-01-01"
}
```

It needs `play` or `source`. On Earth-005 a work must also say when it is set, as `"years": [79, 79]`, or `[-575, -575]` for 575 BC. A single building or site rather than a city takes `"scope": "landmark"`. Any tool and any engine is fine. One file per work means two people never edit the same file.

## Open a new Earth

Add a folder with the next free number and an `earth.json` holding its name, its rule and its seven colours. Copy an existing one to start.

## How cities are kept from disappearing

- **By default a work is only linked**, with its maker named. Nothing is copied.
- **`npm run links`** asks every address weekly whether it still answers. What is missing stays on the globe, marked as gone and without its link.
- **`npm run preserve`** keeps a copy, at the recorded commit, of works whose licence allows it. Works with no licence are never copied. Makers can opt out with `"preserve": false`, and can ask for their entry to be changed or removed.

## Safety

Works open on their makers' own sites, which nobody here runs, so nothing can promise they stay harmless. What is done:

- Before a link leaves for a maker's site, the globe says so and asks you not to sign in, pay or connect a wallet.
- **`npm run safety`** looks every address up weekly in Cloudflare's malware-blocking DNS and the OpenPhish community feed. A listed work keeps its place but loses its links until a person clears it. New or unlisted bad sites can slip through.
- *Report* on any work opens a public issue or a Threads DM to [@adhdpo](https://www.threads.com/@adhdpo).
- A pull request from outside that touches anything but new city files, edits an existing entry or links to a listed address gets a warning comment, the label *needs a look* and a red mark. Nothing in it is executed by that check.

## Many versions of one city

They all stay, and the best received come first, in the city and in the list of cities. Two things count: the GitHub stars of the source repository, refreshed weekly, and one public `reaction` number with the page that shows it:

```json
"reaction": { "count": 1325, "unit": "points", "on": "Hacker News", "url": "https://news.ycombinator.com/item?id=46721802", "seen": "2027-01-02" }
```

Units are not equal, so 1 star counts as 1 upvote (`points`), 20 `likes`, 200 `players` or 2,000 `views`. These rates are a judgement, kept in `site/rank.js`. Works nobody has counted come last. Fetched numbers can be wrong or out of date; corrections are welcome.

## The challenge

There are 492 major cities to fill: national capitals, and cities of a million people or more in Natural Earth's list. One bar shows how many are built, the other how many of those cities' people they cover. Population figures are Natural Earth's too, so they are some years old. A work within 45 km of a city fills it, but a landmark does not. Earth-007 has no challenge. Smaller towns are welcome and get their own place on the globe.

## Run it

```
npm ci
npm test
npm run build   # writes dist/index.html, a single page that opens by itself
```

## Thanks

- [Slop New York](https://github.com/mrdoob/slop-newyork) by mrdoob, which set off much of this.
- [Awesome Slop Cities](https://github.com/zz85/slop-cities) by zz85, where many of the first entries were found. Only names, makers, links and coordinates are used.
- [Rebuilt Earth](https://rebuilt-earth.pages.dev/) by cosmicparadox11, a globe of realistic places, where nearly all of Earth-007 and many landmarks were found. Only names, makers, links and coordinates are used.
- [Slop Cities](https://github.com/huangyingting/slop-cities-globe), many cities in one engine.
- [Isometric Map Finder](https://10015.io/tools/isometric-map-finder), [Isometric Cities](https://isometriccities.com/) and [CityHop](https://cityhop.vercel.app/), where many of Earth-002's maps and other works were found. Only names, makers and links are used.
- Maps and city list: [Natural Earth](https://www.naturalearthdata.com/), public domain.

The code is MIT. Each city belongs to its maker, under its own licence.
