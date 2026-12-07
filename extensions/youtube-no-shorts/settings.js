// The extension's settings, shared by the content script and the popup.
// Saved with chrome.storage.sync, so they follow your Chrome profile.
const SETTINGS = [
  { key: 'hideShorts',     default: true,  label: 'Hide Shorts in feeds & search',   hint: 'Shorts shelves and single Shorts on home, subscriptions, search and the watch-page sidebar' },
  { key: 'hideNav',        default: true,  label: 'Hide Shorts menu items & tabs',   hint: 'The side-menu entry, the channel tab and the search filter chip' },
  { key: 'redirectShorts', default: true,  label: 'Open Shorts as normal videos',    hint: '/shorts/… links play in the regular player' },
  { key: 'debug',          default: false, label: 'Debug mode',                      hint: 'Outline what would be hidden in red instead of hiding it' },
];

const SETTING_DEFAULTS = Object.fromEntries(SETTINGS.map((s) => [s.key, s.default]));
