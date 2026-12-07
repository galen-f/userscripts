// Instagram: Following Only (Chrome extension version of
// instagram-following-only.user.js)
//
// Differences from the userscript:
// - Settings live in chrome.storage and are changed from the toolbar popup.
//   Changes apply to open tabs right away; no reload needed.
// - Posts and boxes are always marked with data-igfo="post" / "box"; CSS
//   switched by data-igfo-* attributes on <html> decides whether they are
//   hidden, outlined (debug) or left alone. That is what lets the toggles
//   work live.
(function () {
  'use strict';

  const settings = { ...SETTING_DEFAULTS };
  const root = document.documentElement;

  /* Labels Instagram shows. If your Instagram isn't in English,
   * add your language's wording to these lists. */
  const SPONSORED_LABELS = ['Sponsored', 'Ad'];
  const SUGGESTED_LABELS = ['Suggested for you', 'Suggested posts', 'Suggested reels', 'Suggested threads'];
  const FOLLOW_LABELS    = ['Follow'];

  // How far (in pixels) from the top of a post a label or Follow button can be
  // and still count as part of the post's header. Keeps comments/captions from
  // triggering false matches.
  const HEADER_ZONE_PX = 120;

  /* ------------------------------------------------------------------ */

  const norm = (s) => (s || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const SPONSORED = SPONSORED_LABELS.map(norm);
  const SUGGESTED = SUGGESTED_LABELS.map(norm);
  const FOLLOW    = FOLLOW_LABELS.map(norm);

  const isHomeFeed = () => location.pathname === '/';

  // ---- 1. Always land on the Following feed --------------------------
  // Only redirects the bare home page ("/"). If you pick another feed that
  // puts its own ?variant=... in the URL, it's left alone.
  function redirectToFollowing() {
    if (!settings.forceFollowing) return;
    const url = new URL(location.href);
    if (url.pathname === '/' && !url.searchParams.has('variant')) {
      url.searchParams.set('variant', 'following');
      location.replace(url.toString());
    }
  }

  // ---- 1b. Block the Reels section -----------------------------------
  // The Reels tab opens at the bare /reels/ and then, within a second,
  // switches the address to the first reel (/reels/<id>/). Reels in your
  // feed and reels people send you also link to /reels/<id>/ or /reel/<id>/,
  // so only the bare /reels/ page and the Reels menu link are blocked. A
  // reel you open from your feed or a message plays as normal.
  const REELS_LINK = 'a[href="/reels/"], a[href="/reels"]';
  const isReelsSection = (pathname) => /^\/reels\/?$/.test(pathname);
  const feedUrl = () => (settings.forceFollowing ? '/?variant=following' : '/');

  function leaveReels() {
    if (!settings.blockReels) return;
    if (isReelsSection(location.pathname)) location.replace(feedUrl());
  }

  // Catch clicks on the Reels link before Instagram starts playing reels.
  document.addEventListener('click', (e) => {
    if (!settings.blockReels) return;
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest && e.target.closest('a[href]');
    if (!link || !isReelsSection(new URL(link.href, location.href).pathname)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    location.assign(feedUrl());
  }, true);

  // Instagram is a single-page app: clicking "Home" changes the URL without
  // reloading, so watch for URL changes. Checked often, because Instagram
  // only stays on the bare /reels/ for a moment.
  let lastHref = location.href;
  setInterval(() => {
    if (location.href !== lastHref) {
      lastHref = location.href;
      redirectToFollowing();
      leaveReels();
      schedule();
    }
  }, 150);

  // ---- 2. Hiding -------------------------------------------------------
  const style = document.createElement('style');
  style.id = 'igfo-style';
  style.textContent = `
    html[data-igfo-posts]:not([data-igfo-debug]) [data-igfo="post"],
    html[data-igfo-boxes]:not([data-igfo-debug]) [data-igfo="box"] {
      display: none !important;
    }
    html[data-igfo-posts][data-igfo-debug] [data-igfo="post"],
    html[data-igfo-boxes][data-igfo-debug] [data-igfo="box"] {
      outline: 3px solid #e11d48 !important;
      outline-offset: -3px;
      opacity: .45;
      position: relative;
    }
    html[data-igfo-posts][data-igfo-debug] [data-igfo="post"]::before,
    html[data-igfo-boxes][data-igfo-debug] [data-igfo="box"]::before {
      content: "Would hide: " attr(data-igfo-reason);
      position: absolute; top: 6px; left: 6px; z-index: 99;
      background: #e11d48; color: #fff;
      font: 600 12px/1.4 system-ui, sans-serif;
      padding: 2px 8px; border-radius: 4px;
    }
    html[data-igfo-reels]:not([data-igfo-debug]) :is(${REELS_LINK}) {
      display: none !important;
    }
    html[data-igfo-reels][data-igfo-debug] :is(${REELS_LINK}) {
      outline: 3px solid #e11d48 !important;
      outline-offset: -3px;
      opacity: .45;
    }
  `;
  (document.head || root).appendChild(style);

  function setFlag(name, on) {
    const attr = `data-igfo-${name}`;
    if (on && !root.hasAttribute(attr)) root.setAttribute(attr, '');
    if (!on && root.hasAttribute(attr)) root.removeAttribute(attr);
  }

  function applyFlags() {
    setFlag('posts', settings.hidePosts);
    setFlag('boxes', settings.hideSuggestionBoxes);
    setFlag('reels', settings.blockReels);
    setFlag('debug', settings.debug);
  }
  applyFlags(); // defaults for now, the saved settings follow in a moment

  let markedCount = 0;
  function mark(el, kind, reason) {
    if (isHandled(el)) return;
    el.setAttribute('data-igfo', kind);
    el.setAttribute('data-igfo-reason', reason);
    markedCount++;
    console.debug(`[IG Following Only] marked ${reason} (total ${markedCount})`, el);
  }
  const isHandled = (el) => el.hasAttribute('data-igfo');

  // Is `el` within the header zone at the top of `post`?
  function inHeader(el, post) {
    const offset = el.getBoundingClientRect().top - post.getBoundingClientRect().top;
    return offset >= 0 && offset < HEADER_ZONE_PX;
  }

  // Find a leaf element in `root` whose whole text equals one of `labels`.
  function findLabel(root, labels, post) {
    for (const el of root.querySelectorAll('span, a, div, h2, h3, h4')) {
      if (el.childElementCount !== 0) continue;
      if (!labels.includes(norm(el.textContent))) continue;
      if (!post || inHeader(el, post)) return el;
    }
    return null;
  }

  function findFollowButton(root, post) {
    for (const btn of root.querySelectorAll('button, div[role="button"]')) {
      if (!FOLLOW.includes(norm(btn.textContent))) continue;
      if (!post || inHeader(btn, post)) return btn;
    }
    return null;
  }

  function countFollowButtons(root) {
    let n = 0;
    for (const btn of root.querySelectorAll('button, div[role="button"]')) {
      if (FOLLOW.includes(norm(btn.textContent))) n++;
    }
    return n;
  }

  // Posts in the feed are <article> elements. Posts from people you follow
  // have no "Follow" button in their header; suggested ones do.
  function checkPosts() {
    for (const post of document.querySelectorAll('article')) {
      if (isHandled(post)) continue;
      if (findLabel(post, SPONSORED, post))      mark(post, 'post', 'sponsored');
      else if (findLabel(post, SUGGESTED, post)) mark(post, 'post', 'suggested');
      else if (findFollowButton(post, post))     mark(post, 'post', 'not followed');
    }
  }

  // "Suggested for you" account boxes: find the heading, then climb up to the
  // smallest container that also holds several Follow buttons and mark that.
  function checkSuggestionBoxes() {
    for (const heading of document.querySelectorAll('span, div, h2, h3, h4')) {
      if (heading.childElementCount !== 0) continue;
      if (!SUGGESTED.includes(norm(heading.textContent))) continue;
      if (heading.closest('article, [data-igfo]')) continue;

      let node = heading.parentElement;
      for (let i = 0; i < 10 && node && node !== document.body; i++, node = node.parentElement) {
        // Never hide the main feed or navigation.
        if (node.matches('main, nav, [role="main"], [role="navigation"]') || node.querySelector('article')) break;
        if (countFollowButtons(node) >= 2) { mark(node, 'box', 'suggestion box'); break; }
      }
    }
  }

  function run() {
    applyFlags(); // in case the page ever resets <html>'s attributes
    // Only touch the home feed, so a post a friend links you to
    // (instagram.com/p/...) or a profile you open is never hidden.
    if (!isHomeFeed()) return;
    if (settings.hidePosts || settings.debug) checkPosts();
    if (settings.hideSuggestionBoxes || settings.debug) checkSuggestionBoxes();
  }

  // Instagram loads posts as you scroll, so re-check whenever the page changes,
  // at most every 250 ms.
  let scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(() => { scheduled = false; run(); }, 250);
  }

  function start() {
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    run();
  }
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start, { once: true });

  // ---- 3. Settings: load the saved ones, and follow changes from the popup
  chrome.storage.sync.get(SETTING_DEFAULTS).then((saved) => {
    Object.assign(settings, saved);
    applyFlags();
    leaveReels();
    redirectToFollowing();
    schedule();
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    for (const [key, { newValue }] of Object.entries(changes)) {
      if (key in settings) settings[key] = newValue ?? SETTING_DEFAULTS[key];
    }
    applyFlags();
    if (changes.blockReels) leaveReels();
    schedule(); // a filter that was off may need to start marking now
  });
})();
