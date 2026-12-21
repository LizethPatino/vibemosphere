# Vibemosphere

**An AI self-reflection diary for artists.**
Upload an illustration and Vibemosphere reads its emotional tone, then pairs it with a real song and a real quote. Your readings build into a journal and a map of where your drawings have been living, emotionally.

![Four Vibemosphere screens: the AI reading with mood tags, a quote and a song; the refine options; the Vibe Journal; and the Vibe Map plotting drawings by valence and arousal.](docs/overview.png)

> **Status:** fully developed and running locally, not deployed yet. Final polish before v1.0.

---

## Why I built it

I'm an illustrator. While many artists feel that AI is taking from them, I wanted to try the opposite: an AI that helps you look again at your own work.

Vibemosphere is a **mirror, not an oracle**. The AI offers a hypothesis about what a drawing feels like. The artist always has the last word.

## What it does

**1. Tape a drawing, and the mirror reads it.**
You upload a digital illustration. The app returns a "stamp" with five parts of one atmosphere: a short title, 3 mood tags, a real song, a two-sentence "Why this vibe?" and a real quote.

<table>
  <tr>
    <td width="33%"><img src="docs/screenshots/01-upload.jpg" alt="Upload screen: an illustration taped into a polaroid, with a Discover the vibe button"></td>
    <td width="33%"><img src="docs/screenshots/02-reading.jpg" alt="Reading screen: the illustration blurs inside the polaroid while the vibe is generated"></td>
    <td width="33%"><img src="docs/screenshots/03-result.jpg" alt="Result screen: the reading Gentle Wonder with mood tags, a quote and a song ticket that opens in Spotify"></td>
  </tr>
  <tr>
    <td align="center">Upload</td><td align="center">Reading</td><td align="center">The stamp</td>
  </tr>
</table>

**2. You have the last word.**
Choose "Yes, that's exactly it", "Close, let's refine it" or "I'll describe it myself". Refine works along human-language axes (Lighter / Deeper, Warmer / Cooler, More energetic / More still, More hopeful / More nostalgic) or in your own words.

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/04-refine.jpg" alt="Feedback screen with refine chips such as Lighter, Deeper and Warmer, and a free-text box"></td>
    <td width="50%"><img src="docs/screenshots/05-another-reading.jpg" alt="Another reading, Soft Pondering, for a drawing of a dog reading a newspaper, with a song by Laufey"></td>
  </tr>
  <tr>
    <td align="center">Refine the reading</td><td align="center">Another drawing, another reading</td>
  </tr>
</table>

**3. Your drawings become a journal and a map.**
Saved readings appear one week per page in the Vibe Journal, with a one-line weekly insight. The Vibe Map plots every drawing on Russell's circumplex model of affect (valence × arousal). It has no narration: if a quadrant is empty, that discovery is yours.

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/06-journal.jpg" alt="Vibe Journal: polaroids of three illustrations with their titles, mood tags and songs, filterable by mood"></td>
    <td width="50%"><img src="docs/screenshots/07-vibe-map.jpg" alt="Vibe Map: drawings plotted as dots across four quadrants named restless, bright, tired and gentle, with a hover preview"></td>
  </tr>
  <tr>
    <td align="center">Vibe Journal</td><td align="center">Vibe Map</td>
  </tr>
</table>

**Even the empty states stay in the notebook's voice.**

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/08-empty-journal.jpg" alt="Empty journal with blank polaroids and a sticky note asking what feeling are you drawing today"></td>
    <td width="50%"><img src="docs/screenshots/09-empty-map.jpg" alt="Empty vibe map for this week with a sticky note: nothing on the map for this stretch"></td>
  </tr>
</table>

## Design principles

The ethical stance shows up as concrete product decisions:

| Decision | Why |
|:---|:---|
| Refine and "I'll describe it myself" | The AI can be wrong, and you can correct it or ignore it completely |
| Humble voice ("Reads as longing…") | The model gives a reading, not a truth |
| Mood tags are hypotheses | Not final labels |
| No diagnosis | The emotion lives in the drawing, not in the person |
| Vibe Map without narration | The system doesn't point at what's missing; the conclusion is the artist's |

## Prompt design and evaluation

- **Grounded framework.** The prompt combines art-therapy practice (five lenses: gesture, space, colour and intensity, form, projective symbol) with Russell's circumplex model of affect.
- **Two steps.** The model first observes silently and fixes a hypothesis (valence + arousal). Only then does it write the reading.
- **Controlled vocabulary.** Mood tags come from a shared map of 29 words grouped by quadrant (`packages/shared/moods.ts`), so the journal and the map stay consistent.
- **Coherence check.** Before returning JSON, the model checks that the tags, song, description, title and quote all point to the same emotional territory.
- **Evaluated like a test suite.** Across 5 major prompt versions, I re-ran the same illustrations through each version, logged every output as good, weak or mixed with the reason, and scored it against my own rubric.

## Reliability and trust

| Piece | What it does |
|:---|:---|
| Spotify Web API validation | Checks that the recommended song exists before it is shown, and links straight to it |
| Music and quote blocklists | Block the clichés the model kept falling back to |
| Digital-illustration only | Clear copy plus a client-side EXIF check that blocks camera photos |
| Differentiated error handling | Retries network and server errors, but not rate limits or overload ("The mirror is resting") |
| Image persistence | Your upload survives any error, so you never have to upload again |
| Provider kept out of the copy | Errors talk about "the mirror", never the AI vendor, so the voice stays consistent |

## Tech stack

**Client:** React 19 · TypeScript · Vite · exifr
**Server:** Node.js · Express · TypeScript
**AI:** Gemini 2.5 Flash (multimodal)
**Data:** Supabase (Postgres + Storage)
**Integrations:** Spotify Web API
**Built with:** Cursor and Claude

## Project structure

```text
vibemosphere/
├── packages/
│   ├── client/   # React app: upload, result, feedback, journal and vibe map screens
│   ├── server/   # Express API: /api/analyze, /api/refine, /api/entries, /api/insight
│   └── shared/   # Mood tags and their (valence, arousal) coordinates
└── package.json  # npm workspaces
```

## Run it locally

You need Node.js, a Gemini API key, a Spotify developer app and a Supabase project with a `vibe_entries` table and a public `illustrations` storage bucket.

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `packages/server/.env`:
   ```bash
   GEMINI_API_KEY=...
   SPOTIFY_CLIENT_ID=...
   SPOTIFY_CLIENT_SECRET=...
   SUPABASE_URL=...
   SUPABASE_SERVICE_KEY=...
   PORT=3001
   ```
3. Start the server and the client in two terminals:
   ```bash
   npm run server
   npm run client
   ```

The client expects the API at `http://localhost:3001`. Set `VITE_API_URL` to point it somewhere else.

## Demo mode

The demo runs without a server or any API keys. Visitors pick one of my illustrations, see a reading the app really produced, and keep a journal and a map in their own browser.

```bash
npm run demo          # run it locally
npm run build:demo    # static build in packages/client/dist (used by vercel.json)
```

To change the drawings, put them in `packages/client/demo-source/` (for example `dream-keeper.png`), start the server with `npm run server`, and run:

```bash
npm run capture:demo
```

This saves each reading and its refinements in `packages/client/src/demo/readings.json`. Drawings that are already saved are skipped; add `-- --redo dream-keeper` to read one again.

## Scope and roadmap

Vibemosphere is a proof of concept for a design hypothesis, not a validated market product. Some limits are deliberate:

- **Desktop first.** Looking at your own work isn't a five-second scroll.
- **No login.** An anonymous session ID in local storage; switching browsers starts a new journal.

**Next, towards v1.0:** Vibe Map on mobile, empty and error states for the map, and a test set of 15–20 illustrations that covers every quadrant.

**Later:** a timeline view of the Vibe Map, re-reading old entries, and external validation of quotes.

## Author

Designed, written and built by **Anggy Lizeth Patiño (Liz)**, software engineer and illustrator. The visual identity and the illustrations used as test content are my own ([@pixy.bong](https://instagram.com/pixy.bong)).

[GitHub](https://github.com/LizethPatino) · [LinkedIn](https://www.linkedin.com/in/lizeth-patino/)

## License

[MIT](LICENSE)
