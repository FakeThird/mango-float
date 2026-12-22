# About `mango-float`

<img width="6000" height="1800" alt="Mango Float README Header" src="https://github.com/user-attachments/assets/fb0b8993-cf2b-470e-ad09-40b29ea8c97b" />

# Creator
- Keith Ashly M. Domingo (Design and Development)

**Date: December, 2026**

# Description

## Summary
**`Mango Float`** is a personal tracker for manga, manhwa, manhua, webtoons and other web comics, in the spirit of a MyAnimeList list. It keeps your library, ratings, reading status and current chapter in one place, fills in each series' details from five databases, and checks every day whether the series you track have a new chapter. Its name and look come from the Filipino mango float: graham cracker for structure, cream for soft surfaces, and mango for highlights.

## Rationale
**`Mango Float`** started as a way to turn thousands of chapter bookmarks scattered across reading sites into one library that can tell you when something new is out. The project focuses on the data: several public APIs, a merge rule that decides which source wins each field, a bookmark importer that can work through thousands of links, and an AI helper that is only used to clean titles and rank matches, never to invent data.

## Key Element: One Search, Five Databases
One search asks MyAnimeList, AniList, MangaDex, MangaUpdates and Pornhwa Database at the same time. Matching results are grouped into one entry per series, and every field is filled from the highest-priority source that has it, so a series is added with its synopsis, genres, tags, staff and dates already in place. The AI never supplies data. Every AI feature has a free fallback, so the app keeps working when the AI is unavailable, out of quota, or switched off.

# Features

**`Mango Float`** offers:

- **Multi-Provider Search** across MyAnimeList, AniList, MangaDex, MangaUpdates and Pornhwa Database, with a filter to choose which providers are used
- **Smart or Raw Results**: smart mode groups, ranks and merges matches; raw mode lists each provider's results separately, with no AI, matching or merging
- **Rich Saved Data**: synopsis, background, start and end dates, genres, tags, serialization, source material, statistics, staff and other titles, filled automatically
- **Library** with rating (1 to 10), reading status, current chapter, a track (star) toggle, and search plus filters by type and starred
- **Pornhwa Type and 18+ Blur**: adult entries are flagged, and their covers stay blurred (and hidden on Home) until the 18+ switch is turned on
- **Daily New-Chapter Check** for tracked series: runs every day, at startup, or on demand, using provider chapter data first and an AI web search as the fallback
- **Home Dashboard** with a spotlight, fresh-chapter and continue-reading rails, shelf stats, top genres and top rated, plus Mark read and a link to each series' chapter source
- **Bookmark Import** for Chrome's exported bookmarks file: AI title cleanup, series grouping, a review page for each match, and removal of imported bookmarks from the file, with a backup and resume support
- **AI Safety Net**: Gemini and Gemma models are tried in order, then an optional OmniRoute gateway, and finally no AI at all (regex title cleanup and title-similarity ranking); failed models are paused automatically, and an `AI_ENABLED` switch turns all AI off
- **Local Storage**: everything is kept in a local JSON file, with no database to set up

# How It Works

## Core Loop
Search for a series (or import your bookmarks), pick the right match, and answer the personal fields: status, chapter, rating and whether to track it. The series is saved with all its merged details. Tracked series are checked every day, and any series with a chapter newer than yours is flagged on the Home page, where you can open the chapter source or mark it as read.

| Condition | Result |
|---|---|
| Series is tracked and the latest known chapter is higher than yours | Flagged as a new chapter |
| You press Mark read, or set your chapter to the latest | Flag cleared |
| Series is not tracked | Never checked, never flagged |
| AI unavailable during a search | Results fall back to title similarity, with a button to show every provider's results |

## Reading Status

| Status | Meaning |
|---|---|
| Continuing | You are reading it |
| Finished | You completed it |
| Dropped | You stopped reading it |
| Haven't started | In your library, not started |

Imported bookmarks start as **Continuing**, with the chapter taken from the bookmark.

## Data Priority
Every provider is queried, but each field comes from the highest-priority provider that has data. Lower providers only fill what is still empty.

| Priority | Provider | Mainly supplies |
|---|---|---|
| 1 | MyAnimeList | synopsis, background, dates, genres, serialization, scores and ranks, authors |
| 2 | AniList | tags, staff, source material, popularity, favourites |
| 3 | MangaDex | alternative titles, tags, chapters |
| 4 | MangaUpdates | latest chapter, categories, publishers |
| 5 | Pornhwa Database | adult series data |

Lists (genres, tags, other titles, staff, serialization) are taken whole from the first provider that has them. Statistics are filled one value at a time.

## Adult Content
Covers are never analyzed. Each entry carries an adult flag, which is set when any provider flags it, and can be changed by hand in the editor.

| Source | Rule |
|---|---|
| MyAnimeList | Its `nsfw` rating is "black", or the genres include Hentai or Erotica |
| AniList | Its adult flag, or the Hentai genre |
| MangaDex | Content rating is erotica or pornographic |
| MangaUpdates | Genres include Adult or Hentai |
| Pornhwa Database | Always adult |
| Type | An adult Korean or Chinese work becomes the `pornhwa` type, which always counts as adult |

## Update Check

| Step | What happens |
|---|---|
| 1 | Tracked series are loaded |
| 2 | Missing provider IDs are looked up by exact title and saved |
| 3 | The latest chapter is read from MangaDex, MangaUpdates and Pornhwa Database; the highest value wins |
| 4 | If no provider has chapter data, a Gemini web search is used, and results far beyond the known chapter are rejected |
| 5 | The new-chapter flag is set and the check time is saved |

By default the check runs daily at 08:00. On startup it runs only if the last check is older than 6 hours.

## Architecture Overview
- **Server:** Node.js with Express on port `5000`. It owns the data file, the provider adapters, the AI helper and the update check.
- **Client:** React (Vite) on port `5173`, which forwards `/api` requests to the server.
- **Import tool:** a temporary Express server on port `5055` that serves the review page and exits when finished.
- **Storage:** `server/data/media.json`. Writes are queued and saved atomically.

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/media` | list all |
| GET | `/api/media/:id` | one entry |
| POST | `/api/media` | add |
| PUT | `/api/media/:id` | update |
| DELETE | `/api/media/:id` | delete |
| GET | `/api/home` | slim items for the Home page |
| GET | `/api/lookup` | multi-provider search (`q`, `providers`, `mode=raw`, `ai=false`) |
| POST | `/api/lookup/record` | fetch details from chosen providers and merge them |
| GET | `/api/updates` | tracked series with new chapters |
| POST | `/api/updates/run` | start a check in the background |
| GET | `/api/updates/status` | check progress and last run |

# Controls Documentation

## Desktop

| Input | Action |
|---|---|
| Search bar and Search button (or Enter) | Search the providers on the Search page, or your own library on the Library page |
| Filter button | Open the filters (providers and smart match on Search; type and starred on Library); Esc or an outside click closes it |
| 18+ switch | Show or blur adult covers (shared by every page) |
| Add manually (Search) | Open a blank editor |
| Add (on a result) | Fetch and merge the details, then open the editor prefilled |
| Star rating | Click a star to rate 1 to 10; click the current value again to clear it |
| Track button | Include the series in the daily check |
| Details, Edit, Delete (Library) | View, change or remove an entry |
| Check now (Home) | Start an update check and watch its progress |
| Click a cover (Home) | Open the series' chapter source in a new tab |
| Mark read (Home) | Set your chapter to the latest |
| Esc or a click outside a dialog | Close it |

## Bookmark Import Page

| Input | Action |
|---|---|
| Match list | Choose the correct match, or "None of these" to enter the details by hand |
| Search again | Search with a different title |
| Save and next | Save the series and remove its bookmarks from the file |
| Skip | Leave the series and its bookmarks for the next run |
| In library, remove bookmarks | Remove the bookmarks of a series you already have |
| Finish and close | Save progress and stop the tool |

# Limitations and Issues

## Known Issues

**1. AI Quota and Availability**
The free AI tier has quotas, and some models can become unavailable. The app pauses a failing model and tries the next one. When every Gemini model is out it uses OmniRoute if configured, and when that is out too it falls back to title similarity. Set `AI_ENABLED=false` to use no AI at all.

**2. Large Libraries**
The Library page renders every card at once, and each save rewrites the JSON file, so a library of several thousand entries can feel slow.

**3. Adult Detection Depends on the Providers**
A title that no provider flags is not blurred, and suggestive (ecchi) titles are not treated as adult. Covers are never analyzed. The flag can be corrected in the editor.

**4. Chapter Data Is Best-Effort**
Series without a provider ID have no chapter data, and the AI web-search fallback can be wrong. Half chapters are rounded down.

**5. Third-Party Services**
All data comes from public APIs that can change, be rate-limited, or go offline. MyAnimeList needs a client ID, and Pornhwa Database needs an API key or it is skipped.

**6. Bookmark Import Is New**
Test it on a copy of your bookmarks file first. A backup (`.bak`) is made before anything is removed, and the tool writes the library file itself, so the server must be stopped while it runs.

**7. Single User, Local Only**
There is no login. Run it on your own computer and do not expose it to the internet.

## Unimplemented Features

The following features are not present in the current build:

- **Live Chrome Bookmark Sync**: the app reads an exported bookmarks file instead
- **Dedicated Chapter-Site Scrapers**: the AI web search fallback is used instead
- **Paging or Lazy Loading** for very large libraries
- **Accounts, Cloud Sync and a Mobile App**
- **Combined Other Titles**: the first provider's list is kept on purpose

# Graphics and Tools
- Language: JavaScript (Node.js, ES modules)
- Server: Express, `node-cron`, `dotenv`
- UI: React with Vite and React Router
- AI: Google Gemini API (Gemini and Gemma models), with an optional OmniRoute gateway as a fallback
- Data: MyAnimeList, AniList, MangaDex, MangaUpdates and Pornhwa Database
- Fonts: [Fredoka](https://fonts.google.com/specimen/Fredoka) and [Nunito](https://fonts.google.com/specimen/Nunito), through [Fontsource](https://fontsource.org/)
- Icons: inline SVG set (shapes from [Lucide](https://lucide.dev/))

# Credits

- **Metadata:** [MyAnimeList](https://myanimelist.net), [AniList](https://anilist.co), [MangaDex](https://mangadex.org), [MangaUpdates](https://www.mangaupdates.com) and [Pornhwa Database](https://pornhwadb.com). The app credits them in its footer, as their terms require.
- **Fonts:** Fredoka and Nunito, released under the [SIL Open Font License](https://openfontlicense.org/)
- **Icons:** [Lucide](https://lucide.dev/), released under the ISC license
- **AI fallback gateway (optional):** [OmniRoute](https://github.com/cheaper-inference/OmniRoute), released under the MIT license
- **Theme:** inspired by the Filipino mango float
- **Concept:** inspired by MyAnimeList-style list trackers

This is an unofficial, non-commercial personal project. It is not affiliated with or endorsed by any provider listed above. All series data, descriptions and covers belong to their respective owners and sources. MangaUpdates data is not used to train AI models; the AI helper only receives titles, years, types, and your own bookmark and chapter details.

# Getting Started: Users
To run **`Mango Float`** you need a computer with internet access.

1. Install [Node.js](https://nodejs.org/) (LTS).
2. Download the project and keep this layout:
   ```
   mango-float/
     server/        API, providers, AI, update check
     client/        React app (Vite)
     tools/         bookmark-import
     .env
     package.json
   ```
3. Install the dependencies:
   ```
   npm install
   ```
   ```
   npm install --prefix client
   ```
4. Create a `.env` file in the project root:
   ```
   PORT=5000
   CLIENT_ORIGIN=http://localhost:5173
   MAL_CLIENT_ID=your_client_id
   PORNHWADB_API_KEY=your_key_or_leave_empty
   GEMINI_API_KEY=your_key_or_leave_empty
   AI_ENABLED=true
   OMNIROUTE_API_KEY=your_key_or_leave_empty
   APP_USER_AGENT=MangoFloat/1.0 (personal project; contact: your_email)
   CHECK_CRON=0 8 * * *
   ```
   - MyAnimeList client ID: create an app at `myanimelist.net/apiconfig`.
   - Gemini key: `aistudio.google.com/apikey`.
   - OmniRoute key (optional AI fallback): run [OmniRoute](https://github.com/cheaper-inference/OmniRoute) locally, then create a key under Dashboard → API Keys.
   - Pornhwa Database key: in your profile settings on the site.
5. Start the server in one terminal:
   ```
   npm run dev
   ```
6. Start the app in a second terminal:
   ```
   npm run dev --prefix client
   ```
7. Open `http://localhost:5173`, search for a series, and add it.

## Importing Your Bookmarks (Optional)
1. In Chrome, open the Bookmark Manager (`Ctrl+Shift+O`), open the ⋮ menu, and choose **Export bookmarks**.
2. Stop the server (Ctrl+C in its terminal).
3. Test on a copy of the file first:
   ```
   node tools/bookmark-import/run.js "C:\path\to\bookmarks-copy.html" --limit=8
   ```
4. Run it on the real file, optionally one folder at a time (quote the whole argument):
   ```
   node tools/bookmark-import/run.js "C:\path\to\bookmarks.html" "--folder=MANGA READ"
   ```
5. A review page opens at `http://localhost:5055`. Confirm each match, answer the fields, and press **Save and next**. You can stop at any time and continue later.

# License

- This project is a personal, non-commercial project.
- **All credits for series data, descriptions, covers, fonts and icons go to their respective owners.**
- Code and anything not credited above is free for personal, non-commercial use.
