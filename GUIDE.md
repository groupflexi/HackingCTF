# @gada.priyank: Code Map (read this first)

Single file: `index.html`. Edit only the section you need so agents don't re-read everything.

| I want to... | Where | Section marker |
|---|---|---|
| Add/edit a practical (CTF) | `DATA.practicals` (1 line each) | `/* DATA */` |
| Add a path or roadmap | `DATA.paths` / `DATA.roadmaps` (list ids) | `/* DATA */` |
| Add AI / Recent Threat / New Release | add tag `"ai"`, `"threat"`, `"new"` to the practical's `tags` | `/* DATA */` |
| Add a tool or commands | `DATA.tools`, then put its id in a practical's `tools` | `/* DATA */` |
| Add a YouTube walkthrough | set the practical's `video:"VIDEO_ID"` | `/* DATA */` |
| Add tasks + questions to a module | `tasks:[{title,html,qs:[{q,a,pts}]}]` inside that practical | `/* DATA */` |
| Add reference links | `refs:[{t,u}]` inside the practical (open in a new tab) | `/* DATA */` |
| Mark a module as not ready | `soon:true` on the practical | `/* DATA */` |
| Change dock icons | `DOCK` rows use `ICONS[key]` (WhiteSur theme, embedded in the `icons` script in `<head>`: never open that line) | |
| Add a task with several accepted answers | separate them with `|` in `q.a`, e.g. `a:"catalog file|catalog"` | `/* DATA */` |
| Placeholder task | `soon:true` on the task | `/* DATA */` |
| Wallpapers / theme | `WN` list and `look()` (Tools app); images live in the `walls` script in `<head>` (never open it) | |
| CTF Lab (old game) modules | `DATA.practicals` entries with `ctf:{level,tasks}`; task ids must match the game's `HH.TASKS` | `/* DATA */` |
| Change the game itself | the `game` script in `<head>` is a bundle of `HackingCTF-main/js` + `css`; edit the source project and rebuild it into `GAME` (never hand-edit) | |
| Phone app | `phone.js` + `totp.js` are embedded verbatim in the main script (block `CTF LAB + PHONE`); the game sends SMS and phone requests by `postMessage` | |
| Social links | `DATA.socials` | `/* DATA */` |
| WhatsApp number | `DATA.whatsapp` (digits, with country code) | `/* DATA */` |
| Change a dock app's content | `APPS = {...}` | `/* APPS */` |
| Add a new dock app | add a row to `DOCK` and a key in `APPS` | `/* APPS */` |
| Points / streak rules | `touch()` and `complete()` | `/* SCORING */` |
| Colours, fonts, window look | `<style>` at the top (CSS variables in `:root`) | |
| WhatsApp widget | `sendWA()` and `#wc` markup | `/* WHATSAPP */` |

## Data shapes
```js
roadmap:  {id,icon,title,desc,paths:[pathIds]}
path:     {id,icon,title,desc,practicals:[practicalIds]}
practical:{id,icon,title,diff,points,tags:[],tools:[toolIds],video:"ytId",desc}
module:   {id,icon,title,desc,practicals:[ids]}
tool:     {id,icon,name,desc,cmds:[]}
```
IDs must be unique. Everything above is plain JS: no build step.

## Scoring
Saved in `localStorage` and a cookie named `gp`: `{pts, done[], streak, days, last}`. +2 for the first visit each day, plus the practical's points when marked complete. The streak grows when you visit on consecutive days. The menu bar shows streak, points and days beside the clock.

## Rules for agents
- Content change? Edit `DATA` only.
- Keep it one self-contained file (no remote images or scripts).
- Don't reformat unrelated sections.

## Tasks and answers
Each practical can hold `tasks`. A task with an empty `qs` is read-only (like an introduction). Questions give 5 points each (`pts` to change), and finishing every question adds the practical's `points`. Answers are checked in the browser, ignoring case, so don't treat them as secret.

## Current content
Roadmap `r-for` (Forensics) has paths macOS, Windows, Linux, Android and iOS. Path `p-mac` holds `fm1` (Part 1, complete), `fm2`, `fm3` and `fm4` (marked `soon`).

## Ratings and appearance
Every module window ends with a 1 to 5 star rating, saved per device in `S.rate`. Mode (auto/light/dark) and wallpaper are saved in `S.theme` and `S.wp` and applied by `applyLook()`. Wallpapers come from WhiteSur-wallpapers (MIT licence).

## CTF Lab and Phone
The dock has **CTF Lab** (the old game, running in a window) and **Phone** (Messages, Scan, Authenticator, Settings). Solving a task in the lab syncs to the module's objectives and adds the same points to the menu-bar score. Modules: Firmware (level 1), Windows (3), Linux (2, 4 to 14). The game keeps its own save under `hackhub.save.v2`.
