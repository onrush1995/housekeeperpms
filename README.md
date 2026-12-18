# Housekeeping Room Board

A housekeeping board for GreenStar Oulu that reads the **Clock PMS+ housekeeping report (PDF)**:

- A landing page (`index.html`) explaining the board, and the board itself (`app.html`)
- **Dashboard**, **Housekeeping report**, **Live monitor** and **Housekeepers** tabs, with filters, grouping and sorting
- Activities per room: departure clean, stayover, stayover with linen change (every 4th night, skipped on Finnish public holidays), vacant dirty clean, arrival check
- Housekeepers are assigned **floors, never individual rooms**. A floor can have one or two housekeepers; two share the whole floor. Auto-assign evens out the work (at most 2 floors per person, 2 people per floor, preferring as few shared floors as possible) and warns when someone's share is over 13 rooms
- **Daily report (1 page)** and **Full report with task sheets** (one page per floor) as PDF downloads

**Storage:** right now the board keeps housekeepers, assignments and the last uploaded report **in the browser only** (the status line says *Saved in this browser only*). Use the same computer and browser each day; clearing browser data empties the board. No sign-in is needed.

Later, to share one board between several computers, follow *Optional: shared board with Firebase* below.

Everything runs in the browser. The PDF is read on your own computer and is not sent anywhere.

## Daily use

Open the board (`app.html`), then:

1. Press **Upload Clock PMS+ report** and choose the day's housekeeping PDF. Check the preview (the totals should show ✓) and press **Load report**.
2. Go to **Housekeepers** and give each floor one or two housekeepers (or press **Auto-assign floors**).
3. Press **Daily report (1 page)** or **Full report with task sheets** and print.

## Turn on GitHub Pages
**Repository → Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `gh-pages` / `(root)` → Save.**

The site will be at <https://onrush1995.github.io/housekeeperpms/> after a minute or two; the board itself is at <https://onrush1995.github.io/housekeeperpms/app.html>.

## Optional: shared board with Firebase (later)
When `firebase-config.js` holds real settings, the page loads Firebase, asks staff to sign in with Google, and everyone shares the same board.

### Create the Firebase project
1. Go to <https://console.firebase.google.com> → **Add project** (Google Analytics is not needed).
2. **Build → Firestore Database → Create database** → choose a European location (e.g. `eur3` or `europe-north1`) → start in **production mode**.
3. **Firestore → Rules**: paste the contents of [`firestore.rules`](firestore.rules), replace the example e-mail addresses with your team's Google accounts, and press **Publish**.
4. **Build → Authentication → Get started → Sign-in method → Google → Enable**.
5. **Authentication → Settings → Authorized domains → Add domain**: `onrush1995.github.io`
6. **Project settings (gear) → Your apps → Web (`</>`)** → register an app → copy the `firebaseConfig` values into [`firebase-config.js`](firebase-config.js) and commit.

## Code
- `index.html`: landing page with information
- `app.html`: the whole app (dashboard, board, PDF reader, auto-assign, PDF reports); no build step
- `src/clock-pms-parser.js`: the Clock PMS+ report reader on its own (same code as in `app.html`)
- `tests/parser-test.js`: checks the reader against a report PDF: `npm install`, then `npm run test-parser -- path/to/report.pdf`
- `firebase-config.js`, `firestore.rules`: optional shared storage (see above)

## Privacy
Guest names from the uploaded report are stored only in the browser that loaded it (or, later, in your own Firebase project, readable only by the accounts listed in `firestore.rules`). Use a staff computer, not a public one. The website itself contains no guest data. Do not commit report PDFs to this repository.
