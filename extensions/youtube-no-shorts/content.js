// YouTube: No Shorts (Chrome extension version of youtube-no-shorts.user.js)
//
// Differences from the userscript:
// - Settings live in chrome.storage and are changed from the toolbar popup.
//   Changes apply to open tabs right away; no reload needed.
// - The hiding CSS is always on the page, switched on and off by
//   data-ytns-* attributes on <html>. That way it's in place from the very
//   first paint, before the saved settings have finished loading.
(function () {
  'use strict';

  const settings = { ...SETTING_DEFAULTS };
  const root = document.documentElement;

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
    // "Shorts" filter chips, marked by hideShortsChips() below
    '[data-ytns-chip]',
  ];

  const HIDE_RULE  = '{ display: none !important; }';
  const DEBUG_RULE = '{ outline: 3px solid #e11d48 !important; outline-offset: -3px; opacity: .4 !important; }';

  // Two rules per selector: hide normally, outline in debug mode. One rule
  // per selector, so one selector a browser doesn't understand can't knock
  // out the rest.
  function buildCss(flag, selectors) {
    return selectors.flatMap((s) => [
      `html[data-ytns-${flag}]:not([data-ytns-debug]) ${s} ${HIDE_RULE}`,
      `html[data-ytns-${flag}][data-ytns-debug] ${s} ${DEBUG_RULE}`,
    ]).join('\n');
  }

  const style = document.createElement('style');
  style.id = 'ytns-style';
  style.textContent = buildCss('shorts', CONTENT_SELECTORS) + '\n' + buildCss('nav', NAV_SELECTORS);
  (document.head || root).appendChild(style);

  function setFlag(name, on) {
    const attr = `data-ytns-${name}`;
    if (on && !root.hasAttribute(attr)) root.setAttribute(attr, '');
    if (!on && root.hasAttribute(attr)) root.removeAttribute(attr);
  }

  function applyFlags() {
    setFlag('shorts', settings.hideShorts);
    setFlag('nav', settings.hideNav);
    setFlag('debug', settings.debug);
  }
  applyFlags(); // defaults for now, the saved settings follow in a moment

  /* ------------------------------------------------------------------
   * 2. Things CSS can't match by text: the "Shorts" filter chip on search
   *    and home. Checked whenever the page changes, at most every 300 ms.
   *    Chips are only marked here; the CSS above decides whether to hide.
   * ------------------------------------------------------------------ */
  function hideShortsChips() {
    for (const chip of document.querySelectorAll('yt-chip-cloud-chip-renderer, chip-shape, ytm-chip-cloud-chip-renderer')) {
      if (chip.hasAttribute('data-ytns-chip')) continue;
      if (chip.textContent.trim() === 'Shorts') chip.setAttribute('data-ytns-chip', '1');
    }
  }

  let scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(() => {
      scheduled = false;
      applyFlags(); // in case the page ever resets <html>'s attributes
      hideShortsChips();
    }, 300);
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

  /* ------------------------------------------------------------------
   * 4. Settings: load the saved ones, and follow changes from the popup.
   * ------------------------------------------------------------------ */
  chrome.storage.sync.get(SETTING_DEFAULTS).then((saved) => {
    Object.assign(settings, saved);
    applyFlags();
    redirectIfShorts();
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    for (const [key, { newValue }] of Object.entries(changes)) {
      if (key in settings) settings[key] = newValue ?? SETTING_DEFAULTS[key];
    }
    applyFlags();
    if (changes.redirectShorts) redirectIfShorts();
  });
})();
