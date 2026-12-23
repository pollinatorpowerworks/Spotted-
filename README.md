# Spotted!

A nature hunt for individuals or teams. Pick **30, 60 or 90 minutes**. The default is 60.

## Play on one phone

Choose **Play on one phone**, add each player or team, pick the length and tap **Start walk on this phone**. Pass the phone and select the right player when logging a find. No code is needed. **Friends** remembers nicknames in this browser.

## Play on separate phones

Everyone needs internet access and permission to open the site. A walk code does not grant site access. Each phone plays as one person or team.

1. One person chooses **Host a walk**, enters a name, selects a duration and taps **Create walk code**.
2. The host can use **Copy invitation** to copy a message with the host nickname, duration, rules, link and code or give the group the eight-character code. The link does not grant site access. The timer has not started yet.
3. Other players open Spotted! and choose **Join a walk**. Each enters the code, adds a distinct nickname or team name, reviews the walk and taps **Join walk**.
4. The host checks the roster and taps **Start together**. Joining closes immediately. Up to 20 phones can participate, including the host.

If a player is missing, check that they used the right code before starting. If the timer has started, use a new walk to include late arrivals. The host can finish early. Keep the same browser throughout the game.

## Score and save

Tap a category such as **Birds**, describe what you saw and tap **Next · Check identification**. Photos are optional. Choose **Save for later** if unsure. Unchecked finds earn zero. Use **Edit** before time runs out to record the species, choose **Yes, I checked it**, name your source and select 1–10 points. Agree on the scale before your walk. Points do not measure scientific rarity. The game catches repeated names per team but cannot recognize synonyms or verify identifications.

Highest score wins and ties share the win. Use **Print badge** for a souvenir and **Save journal & return** to archive the discoveries in this browser.

## How the software works

- `index.html` contains the page and styles. `app.js` draws the landscape, manages forms, calculates scores and stores friends, photos and journal entries in browser storage. Clearing site data removes them.
- `server.mjs` handles online play. A random code identifies a room. A separate browser key identifies each player. The host starts the shared countdown using server time. The lobby refreshes about every eight seconds. Active walks refresh about every 30 seconds. Tap Refresh for an immediate update.
- Room data includes nicknames, finds, sources and scores. Photos stay local unless you explicitly share them through your phone. Identification tools run separately. No suggestions are imported automatically. Rooms close 24 hours after creation. Vercel Blob also schedules records for deletion one day after their last write.
- `sw.js` caches the page for offline navigation. Online games require a connection. For a standalone game run the build below and open `dist/Spotted!.html` in a browser that supports local storage.

## Build and test

Use Node.js 22 or later. Run npm ci to install the Vercel server dependency.

```sh
node --check app.js
node test.mjs
node build.mjs
```

The tests use an in-memory storage substitute. The build embeds the browser code in a Worker module at `dist/server/index.js`. For Vercel, deploy the repository root with the Other preset and a private Blob store connected to the project. The /api/game function uses BLOB_STORE_ID and Vercel OIDC. Keep the project root as the output directory. The separate Worker build uses an R2 binding named BUCKET. The standalone HTML supports one phone.

## Discovery checklist

Each player or team has a separate checklist. On one phone, use the selector above the list to switch teams. The first scored find in a category checks it off. Additional species in that category can score points, but the category counts once. If the last scored find in a category loses its points, the checkmark disappears.

The five main categories are birds, flowers and plants, trees, fungi and insects. Tracks and signs and the mosses, lichens and ferns group are optional. Optional finds can earn points. Completing the checklist adds no bonus and is not required to win.
