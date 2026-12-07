# userscripts

Personal userscripts for [Tampermonkey](https://www.tampermonkey.net/) / [Violentmonkey](https://violentmonkey.github.io/).

## Scripts

### Instagram: Following Only — `instagram-following-only.user.js`

Opens the Following feed by default and hides sponsored posts, suggested posts and "Suggested for you" boxes on instagram.com. Purely cosmetic: it only hides things in your browser and sends nothing to Instagram.

**Toggles** (userscript manager menu → this script):
- Open Following feed by default
- Hide suggested & sponsored posts
- Hide "Suggested for you" boxes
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
