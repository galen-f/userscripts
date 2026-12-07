// ==UserScript==
// @name         YouTube: No Shorts
// @namespace    igfo.local
// @version      1.0.0
// @description  Hides YouTube Shorts everywhere: home, subscriptions, search, watch-page sidebar, channel tabs and the side menu. Optionally opens any Shorts link in the normal video player instead.
// @match        https://www.youtube.com/*
// @match        https://m.youtube.com/*
// @run-at       document-start
// @noframes
// @homepageURL  https://github.com/galen-f/userscripts
// @updateURL    https://raw.githubusercontent.com/galen-f/userscripts/main/youtube-no-shorts.user.js
// @downloadURL  https://raw.githubusercontent.com/galen-f/userscripts/main/youtube-no-shorts.user.js
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_addStyle
// ==/UserScript==

(function () {
  'use strict';

  /* ------------------------------------------------------------------
   * Settings: toggle from your userscript manager's menu
   * (Tampermonkey / Violentmonkey icon -> this script). The page reloads
   * after each change.
   * ------------------------------------------------------------------ */
  const settings = {
    hideShorts:     GM_getValue('hideShorts', true),     // Shorts shelves and individual Shorts in feeds, search, sidebar
    hideNav:        GM_getValue('hideNav', true),        // "Shorts" in the side menu, channel tabs and search filters
    redirectShorts: GM_getValue('redirectShorts', true), // open /shorts/ links in the regular player
    debug:          GM_getValue('debug', false),         // outline in red instead of hiding
  };

  function addToggle(key, label) {
    GM_registerMenuCommand(`${settings[key] ? '✅' : '⬜'} ${label}`, () => {
      GM_setValue(key, !settings[key]);
      location.reload();
    });
  }
  addToggle('hideShorts',     'Hide Shorts in feeds & search');
  addToggle('hideNav',        'Hide Shorts menu items & tabs');
  addToggle('redirectShorts', 'Open Shorts as normal videos');
  addToggle('debug',          'Debug mode (outline instead of hide)');

  const SHORTS_LINK = 'a[href*="/shorts/"]';

  /* ------------------------------------------------------------------
   * 1. Hiding, done with CSS so it's instant and costs nothing while
   *    scrolling. YouTube renames its elements now and then; if Shorts
   *    reappear somewhere, turn on debug mode, right-click -> Inspect the
   *    Short, and add its container element to the matching list.
   * ------------------------------------------------------------------ */
  const CONTENT_SELECTORS = [
    // Shorts shelves (home, subscriptions, search, channel home, watch sidebar)
    'ytd-reel-shelf-renderer',
    'ytd-rich-shelf-renderer[is-shorts]',
    'ytd-rich-section-renderer:has(ytd-rich-shelf-renderer[is-shorts])',
    'ytd-rich-section-renderer:has(ytm-shorts-lockup-view-model)',
    'ytd-rich-section-renderer:has(ytm-shorts-lockup-view-model-v2)',
    'grid-shelf-view-model:has(ytm-shorts-lockup-view-model)',
    'grid-shelf-view-model:has(ytm-shorts-lockup-view-model-v2)',
    'ytd-item-section-renderer:has(> #contents > ytd-reel-shelf-renderer:only-child)',

    // Individual Shorts mixed in with regular videos
    `ytd-rich-item-renderer:has(${SHORTS_LINK})`,
    `ytd-video-renderer:has(${SHORTS_LINK})`,
    `ytd-grid-video-renderer:has(${SHORTS_LINK})`,
    `ytd-compact-video-renderer:has(${SHORTS_LINK})`,
    `yt-lockup-view-model:has(${SHORTS_LINK})`,
    `ytd-notification-renderer:has(${SHORTS_LINK})`,
    'ytm-shorts-lockup-view-model',
    'ytm-shorts-lockup-view-model-v2',

    // Mobile site (m.youtube.com)
    'ytm-reel-shelf-renderer',
    'ytm-rich-section-renderer:has(ytm-reel-shelf-renderer)',
    'ytm-rich-section-renderer:has(ytm-shorts-lockup-view-model)',
    `ytm-rich-item-renderer:has(${SHORTS_LINK})`,
    `ytm-video-with-context-renderer:has(${SHORTS_LINK})`,
    `ytm-compact-video-renderer:has(${SHORTS_LINK})`,
  ];

  const NAV_SELECTORS = [
    // Side menu (full and collapsed)
    'ytd-guide-entry-renderer:has(a[title="Shorts"])',
    'ytd-guide-entry-renderer:has(a[href="/shorts"])',
    'ytd-mini-guide-entry-renderer[aria-label="Shorts"]',
    'ytd-mini-guide-entry-renderer:has(a[href="/shorts"])',
    // "Shorts" tab on channel pages
    'yt-tab-shape[tab-title="Shorts"]',
    'tp-yt-paper-tab:has(> .tab-content[title="Shorts"])',
    // Mobile bottom bar
    'ytm-pivot-bar-item-renderer:has(.pivot-shorts)',
  ];

  function buildCss(selectors) {
    const rule = settings.debug
      ? '{ outline: 3px solid #e11d48 !important; outline-offset: -3px; opacity: .4 !important; }'
      : '{ display: none !important; }';
    // One rule per selector, so one selector a browser doesn't understand
    // can't knock out the rest.
    return selectors.map((s) => `${s} ${rule}`).join('\n');
  }

  let css = '';
  if (settings.hideShorts) css += buildCss(CONTENT_SELECTORS) + '\n';
  if (settings.hideNav)    css += buildCss(NAV_SELECTORS) + '\n';
  css += '[data-ytns-hidden="1"] { display: none !important; }\n';
  css += '[data-ytns-debug="1"] { outline: 3px solid #e11d48 !important; opacity: .4 !important; }\n';
  GM_addStyle(css);

  /* ------------------------------------------------------------------
   * 2. Things CSS can't match by text: the "Shorts" filter chip on search
   *    and home. Checked whenever the page changes, at most every 300 ms.
   * ------------------------------------------------------------------ */
  function hideShortsChips() {
    if (!settings.hideNav) return;
    for (const chip of document.querySelectorAll('yt-chip-cloud-chip-renderer, chip-shape, ytm-chip-cloud-chip-renderer')) {
      if (chip.hasAttribute('data-ytns-hidden') || chip.hasAttribute('data-ytns-debug')) continue;
      if (chip.textContent.trim() === 'Shorts') {
        chip.setAttribute(settings.debug ? 'data-ytns-debug' : 'data-ytns-hidden', '1');
      }
    }
  }

  let scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(() => { scheduled = false; hideShortsChips(); }, 300);
  }

  function startObserver() {
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    schedule();
  }
  if (document.body) startObserver();
  else document.addEventListener('DOMContentLoaded', startObserver, { once: true });

  /* ------------------------------------------------------------------
   * 3. Open Shorts in the normal player: /shorts/ID -> /watch?v=ID
   * ------------------------------------------------------------------ */
  function shortsIdFrom(pathname) {
    const m = pathname.match(/^\/shorts\/([A-Za-z0-9_-]{6,})/);
    return m ? m[1] : null;
  }

  function redirectIfShorts() {
    if (!settings.redirectShorts) return;
    const id = shortsIdFrom(location.pathname);
    if (id) location.replace(`${location.origin}/watch?v=${id}`);
  }
  redirectIfShorts();

  // Catch clicks on Shorts links before YouTube opens its Shorts player.
  document.addEventListener('click', (e) => {
    if (!settings.redirectShorts) return;
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest && e.target.closest(SHORTS_LINK);
    if (!link) return;
    const id = shortsIdFrom(new URL(link.href, location.href).pathname);
    if (!id) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    location.assign(`${location.origin}/watch?v=${id}`);
  }, true);

  // YouTube changes pages without reloading, so also watch the URL.
  let lastHref = location.href;
  setInterval(() => {
    if (location.href !== lastHref) {
      lastHref = location.href;
      redirectIfShorts();
      schedule();
    }
  }, 400);
})();
