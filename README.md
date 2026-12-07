# userscripts

Personal userscripts for [Tampermonkey](https://www.tampermonkey.net/) / [Violentmonkey](https://violentmonkey.github.io/).

## Scripts

### Instagram: Following Only — `instagram-following-only.user.js`

Opens the Following feed by default and hides sponsored posts, suggested posts, "Suggested for you" boxes and the Reels section on instagram.com. Purely cosmetic: it only hides things in your browser and sends nothing to Instagram.

**Toggles** (userscript manager menu → this script):
- Open Following feed by default
- Hide suggested & sponsored posts
- Hide "Suggested for you" boxes
- Block the Reels section — hides Reels in the menu and sends the Reels tab (`/reels/`) back to your feed. Reels posted by people you follow still show in your feed, and a reel you open from your feed or that someone sends you still plays.
- Debug mode — outlines what would be hidden, with the reason, instead of hiding it

If Instagram changes its wording or your Instagram isn't in English, edit the label lists near the top of the script.

### YouTube: No Shorts — `youtube-no-shorts.user.js`

Hides YouTube Shorts everywhere: Shorts shelves and individual Shorts on the home page, subscriptions, search results and the watch-page sidebar, plus the Shorts entry in the side menu, the Shorts tab on channels and the Shorts search filter. Any Shorts link you do open plays in the normal video player instead. Works on youtube.com and m.youtube.com.

**Toggles** (userscript manager menu → this script):
- Hide Shorts in feeds & search
- Hide Shorts menu items & tabs
- Open Shorts as normal videos
- Debug mode — outlines what would be hidden instead of hiding it

Hiding is done with CSS (`:has()` selectors), so it needs a reasonably recent browser. If Shorts reappear somewhere after a YouTube redesign, turn on debug mode, inspect the Short, and add its container element to the selector lists near the top of the script.

## Installing

With Tampermonkey or Violentmonkey installed, click the install link and confirm:

- [Install Instagram: Following Only](https://raw.githubusercontent.com/galen-f/userscripts/main/instagram-following-only.user.js)
- [Install YouTube: No Shorts](https://raw.githubusercontent.com/galen-f/userscripts/main/youtube-no-shorts.user.js)

Installed this way, your userscript manager checks this repo for updates automatically. When a script changes, bump its `@version` so the update gets picked up.

## Chrome extensions (no userscript manager needed)

Both scripts are also in [`extensions/`](extensions) as standalone Chrome extensions (Manifest V3):

- `extensions/youtube-no-shorts/`
- `extensions/instagram-following-only/`

They do the same things as the userscripts. The toggles are in a popup instead of the userscript manager menu: click the extension's icon in the toolbar (pin it from the puzzle-piece menu). Changes apply to open tabs right away, and settings sync with your Chrome profile.

**To install:** download or clone this repo, open `chrome://extensions`, switch on **Developer mode** (top right), click **Load unpacked**, and pick the extension's folder. Other Chromium browsers (Edge, Brave, Arc, Vivaldi) work the same way.

**Updating:** unpacked extensions don't update themselves. Pull the latest files, then click the reload icon on the extension's card in `chrome://extensions`.

**Editing:** the selector lists and label lists are near the top of each extension's `content.js`, the same as in the userscripts. If you change one, make the same change in the matching `.user.js` so the two versions stay in step. The toggles are listed in `settings.js`.

Don't run an extension and the matching userscript together; turn one of them off.
