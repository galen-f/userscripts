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

## Installing

With Tampermonkey or Violentmonkey installed, click the install link and confirm:

- [Install Instagram: Following Only](https://raw.githubusercontent.com/galen-f/userscripts/main/instagram-following-only.user.js)

Installed this way, your userscript manager checks this repo for updates automatically. When a script changes, bump its `@version` so the update gets picked up.
