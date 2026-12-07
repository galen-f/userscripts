// The extension's settings, shared by the content script and the popup.
// Saved with chrome.storage.sync, so they follow your Chrome profile.
const SETTINGS = [
  { key: 'forceFollowing',      default: true,  label: 'Open Following feed by default',  hint: 'The home page opens on posts from people you follow, newest first' },
  { key: 'hidePosts',           default: true,  label: 'Hide suggested & sponsored posts', hint: 'Ads, suggested posts and posts from accounts you don’t follow' },
  { key: 'hideSuggestionBoxes', default: true,  label: 'Hide “Suggested for you” boxes', hint: 'Account suggestions in the feed and the sidebar' },
  { key: 'blockReels',          default: true,  label: 'Block the Reels section',         hint: 'Hides Reels in the menu and sends the Reels tab back to your feed. Reels in your feed or that someone sends you still play.' },
  { key: 'debug',               default: false, label: 'Debug mode',                      hint: 'Outline what would be hidden, with the reason, instead of hiding it' },
];

const SETTING_DEFAULTS = Object.fromEntries(SETTINGS.map((s) => [s.key, s.default]));
