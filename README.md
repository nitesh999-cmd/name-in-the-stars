# Name in the stars

**27 stars fell out of someone's name. They fly out over the Earth at night, catch them, and the name lights up in the sky.**

<img src="docs/demo.webp" alt="A comet flies over the Earth at night catching stars. They spell the name Asha as a constellation, then the sun rises and the card says Happy Diwali, Asha." width="300">

**[Play it, then write one for someone](https://nitesh999-cmd.github.io/name-in-the-stars/)**. It works on a phone, with nothing to install and no account.

- **A name, not a year.** Any name becomes a constellation, in English, हिन्दी, मराठी or తెలుగు. Other scripts use the phone's own font.
- **Each star plays a note.** Catch all 27 and you've played the tune.
- **The sun rises where they live.** Pick from 27 places around the world.
- **The card is the link.** There is no server and no database. The name sits after the `#`, which browsers never send to the site. Anyone you give the link to can read it.
- **You press Send.** Write one name or sixty, and your phone's own share menu opens for each. Nothing is sent for you.

## Make it yours

Occasions, words, colours, tunes and places are all in [`occasions.js`](occasions.js). Add a line and it shows up in the form:

```js
naming: { label: 'New baby', greet: 'Welcome, little one', wish: 'The sky made room for you.', star: [1, 0.8, 0.9], tune: LITTLE_TUNE },
```

To run it, serve the folder with anything, such as `npx serve`. To host it, put these files on any static site and change the two addresses that point here: the preview picture in `index.html`, and `SITE` in `skill/name-in-the-stars/scripts/links.mjs`. For one file that works offline, run `node build.mjs`.

## Use it from Claude

[`skill/name-in-the-stars`](skill/name-in-the-stars/SKILL.md) is an agent skill. Give Claude a list of people and an occasion, and it writes a line for each one, minds the festival details (when not to say "Happy", what a family may call the day), and hands back a link per person.

- **Claude Code:** copy that folder into `~/.claude/skills/`
- **Claude apps:** zip that folder and add it where you manage your skills

## A film, for people who don't tap links

[`film/`](film) makes a 13 second Christmas film with each person's name. Every frame and every note is drawn in code. You need Node and ffmpeg.

```bash
cd film && npm install && node film.mjs people.sample.json
```

## What's inside

| File | What it does |
|---|---|
| `game.js` | The sky, the Earth, the game and the sound. WebGL, no libraries |
| `link.js` | Packs a card into a link and reads it back |
| `occasions.js` | The part to edit |
| `tools/make-earth.py` | Draws the map from open data |
| `tests/smoke.mjs` | Plays four cards from start to finish in a real browser, fills in the form, and tries broken links: `npm install && npx playwright install chromium && npm test` |

It lowers its own picture quality on slower phones, plays from a keyboard, and shows a plain card where WebGL is missing. With reduced motion on you get fewer sparks and a gentler countdown, though the flight still moves.

How any name becomes a constellation: the page draws the name in a plain font, thins every stroke to one pixel, spreads stars along the strokes, and lights the nearest strokes as each star comes home.

MIT licence. The map, fonts and tunes are listed in [CREDITS.md](CREDITS.md).
