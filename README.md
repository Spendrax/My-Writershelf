# My Writershelf
An attic nook to keep up with the books you're writing. Your Google Docs sit on the shelf as spines that fill up
as you write; a daily word goal, a streak and a buddy keep you going. Plain HTML, CSS and JavaScript — no build
step, no libraries. Sibling of My Bookshelf and My Gameshelf.
Live at https://spendrax.github.io/My-Writershelf/

## How it fits together
- `index.html` holds the page: the three walls (Goals, Attic, Stats) and every pop-up sheet.
- The scripts load in number order. `01-core.js` comes first and everything else uses it.
- Files talk through small events: after any change to the books, `save()` sends `emit('change')`,
  and the shelf, the walls and the buddy redraw themselves with `on('change', …)`.
- Books and settings are kept on the phone in `localStorage` (`ws.books`, `ws.set`; `ws.set.look` is what you chose in Customize); what you're typing in
  "Write here" is in `ws.draft.<book id>` until Google has it.
- Word counts: every time a book's count changes, the difference goes on today's log (`setWords` in `01-core.js`).
  That log drives the daily goal, the streak, the stats and the medals.

## Where things are
| File | What's in it |
|---|---|
| `index.html` | The page: the attic, the walls and every pop-up sheet |
| `css/base.css` | Colours (the string-light colour is `--led`), fonts, top bar, form fields |
| `css/attic.css` | Roof, string lights, round window and its views, today's pinned note, the shelf and spines, the floor (the same on the three walls) and the rug |
| `css/buddy.css` | The buddy: its colours, blinking, tail, walking legs, moods, tricks, speech bubble, yarn, confetti |
| `css/room.css` | Light by time of day, weather inside, seasonal decorations, shelf decorations, the prompt note, the sprint bar |
| `css/walls.css` | Turning the walls, the + button, wall dots, Update button, cards on the Goals and Stats walls |
| `css/sheets.css` | Pop-up sheets, buttons, toast, the book card, the "Write here" sheet, Customize |
| `js/01-core.js` | Saving books and settings, events, helpers, the word log / daily goal / streak, drawing a spine |
| `js/02-google.js` | Google sign-in and talking to Google. **The Google client ID and API key go here** |
| `js/03-docs.js` | Picking Google Docs, reading their word counts (on open, on return, on ⟳) |
| `js/04-book-form.js` | The add/edit form, removing a book |
| `js/05-book-card.js` | The card shown when you tap a book, with its chapters (from the Doc's headings) |
| `js/06-attic.js` | Today's note and the shelves (Writing, To continue later, Dropped, Finished: `SHELVES` in 01-core.js) |
| `js/07-turning-walls.js` | Swiping round the hexagon: Goals ← Attic → Stats |
| `js/08-buddy.js` | The buddy: drawing each animal (the `ANIMALS` list) and its hats (`HATS`), its moods, what it says |
| `js/09-goals-stats.js` | The Goals wall and the Stats wall: medals (`MEDALS`, each wins a hat and a shelf decoration), the writing calendar |
| `js/10-write.js` | Open and write: the whole Google Doc, change any paragraph, keep writing at the end, save |
| `js/11-settings-backup.js` | Settings, saving and loading a backup file |
| `js/12-drive-backup.js` | Automatic Google Drive backup and syncing between devices |
| `js/13-install-update.js` | Offline copy, "Update now" button, Install button |
| `js/14-whats-new.js` | The "What's new" card: add an entry to `NEWS` for each important update |
| `js/16-buddy-moves.js` | The buddy's walks along the floor and over to the other walls; jumping up onto things, picking it up, landing, the food bowls |
| `js/17-customize.js` | The 🎨 sheet: string lights, walls, floor, rug, window, animal, fur (the `LOOKS` list); turning the room to what you're changing |
| `js/18-weather.js` | The real weather in the attic's window (place from the helper, weather from Open-Meteo) |
| `js/19-achievements.js` | Noticing new medals and unlocking their hats |
| `js/20-buddy-play.js` | Playing with the buddy: tap, double tap, petting, tap the floor to call it |
| `js/21-room-life.js` | Light by time of day, rain/lightning/snow inside, rain and thunder sounds, seasons, medal decorations |
| `js/22-buddy-life.js` | The buddy's levels and tricks (`TRICKS`), butterfly, hello, yarn ball, peeking while you write, confetti |
| `js/23-sprint.js` | Writing sprints with the candle bar |
| `js/24-prompts.js` | The idea of the day (`PROMPTS`) |
| `js/25-reminder.js` | The daily reminder: subscribing, telling the helper, the notification's words |
| `js/26-format.js` | Formatting in Open and write (bold… sizes, fonts, colours, links, headings, lists, alignment, undo): reading it from the Doc, the toolbar, sending it back |
| `js/27-find.js` | Find and replace in the whole book |
| `js/28-page.js` | Text size, light page and focus mode while writing |
| `js/29-cards.js` | Characters & notes: cards for each book's characters, places and ideas |
| `js/30-book-stats.js` | Book stats on the book card, and your writing hours on the stats wall |
| `js/32-speech.js` | Read aloud and dictation while writing |
| `js/33-grammar.js` | Spelling and grammar check (LanguageTool) |
| `js/34-comments.js` | The Doc's Google Docs comments: read, reply, resolve |
| `js/35-history.js` | A paragraph's older versions, from the Doc's history |
| `js/36-plot.js` | The plot board and the timeline in a book's notes |
| `js/37-deadline.js` | A book's deadline: words a day and when you'd finish |
| `js/38-share.js` | A picture of a book's progress, to share |
| `js/39-names.js` | Name ideas for characters and places |
| `js/40-ambience.js` | Ambient sounds while writing, made by the phone |
| `js/41-interview.js` | Character interviews on a character's card |
| `js/42-quests.js` | Weekly quests and their shelf decorations |
| `js/43-wrapped.js` | Your year in writing |
| `js/44-world-map.js` | The story's map in a book's notes |
| `js/45-buddy-reacts.js` | Your buddy reacting to what you saved |
| `js/46-moodboard.js` | The mood board in a book's notes |
| `tools/draw-icon.py` | Draws the three app icons (the page and the quill) |
| `js/31-export.js` | Downloading a book as text or as an e-book (EPUB, made in the phone) |
| `js/15-languages.js`, `js/lang/` | The app in French, Spanish, Haitian Creole, Portuguese, German, Italian |
| `tools/cloudflare-helper.js` | This app's own Cloudflare Worker: the Google sign-in, your rough position for the weather, earlier versions of a Doc |
| `tools/reminders.js` | The daily reminders, sent by the Worker every 15 minutes (kept in the KV space "My writershelf reminders") |
| `sw.js` | The offline copy. Bump `V` on every release, and list any new file in `SHELL` |

## Releasing an update
1. Bump `VERSION` in `js/01-core.js` and `V` in `sw.js`.
2. Important update? Add an entry at the top of `NEWS` in `js/14-whats-new.js`.
3. New text on screen? Add it to every file in `js/lang/`.
4. Run the tests (below), then push.

## Setting up Google (once)
The app has its own Google Cloud project and its own Cloudflare Worker, separate from the other apps.
Until this is done the app works by hand (no Docs, no Drive backup).

**Google Cloud** — https://console.cloud.google.com
1. Create a new project, for example "My Writershelf".
2. APIs & Services → Library → enable **Google Drive API**, **Google Docs API** and **Google Picker API**.
3. Google Auth Platform → Get started: app name "My Writershelf", audience **External**.
   Data access → add the scopes `…/auth/drive.file` and `…/auth/drive.appdata`.
   Audience → **Publish app** (in "Testing", Google signs you out every 7 days; these two scopes need no review).
4. Google Auth Platform → Clients → Create client → **Web application** →
   Authorized JavaScript origins: `https://spendrax.github.io`. Keep the **Client ID** and the **Client secret**.
5. APIs & Services → Credentials → Create credentials → **API key**. Restrict it to websites
   `https://spendrax.github.io/*` and to the Google Picker API.

**Cloudflare** — https://dash.cloudflare.com
6. Workers & Pages → Create → Import a repository → this repo (its name must be the one in `wrangler.toml`: `my-writershelf`).
7. The Worker → Settings → Variables and Secrets → add two secrets: `GOOGLE_ID` (the Client ID) and
   `GOOGLE_SECRET` (the Client secret). Check https://my-writershelf.spendraxapp.workers.dev/ping answers.

**The app**
8. In `js/02-google.js`, fill in `GOOGLE_CLIENT_ID` and `GOOGLE_API_KEY` (both are fine to be public; the
   secret never goes in the repo). If the Worker got another address, change `HELPER` there too.

## Tests
```
python3 -m http.server 8765 &
python3 tests/smoke.py        # the whole app in a phone-size browser, Google faked, plus French
node tests/files_exist.mjs    # the offline copy has every file it needs
node tests/helper.test.mjs    # the Cloudflare helper: reminders and Doc versions
```
