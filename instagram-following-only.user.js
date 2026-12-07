// ==UserScript==
// @name         Instagram: Following Only
// @namespace    igfo.local
// @version      1.1.1
// @description  Opens the Following feed by default and hides suggested posts, sponsored posts, "Suggested for you" boxes and the Reels section on instagram.com. Purely cosmetic: it only hides things in your browser.
// @match        https://www.instagram.com/*
// @run-at       document-start
// @noframes
// @homepageURL  https://github.com/galen-f/userscripts
// @updateURL    https://raw.githubusercontent.com/galen-f/userscripts/main/instagram-following-only.user.js
// @downloadURL  https://raw.githubusercontent.com/galen-f/userscripts/main/instagram-following-only.user.js
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_addStyle
// ==/UserScript==

(function () {
  'use strict';

  /* ------------------------------------------------------------------
   * Settings: toggle these from your userscript manager's menu
   * (Tampermonkey / Violentmonkey icon -> this script). The page reloads
   * after each change.
   * ------------------------------------------------------------------ */
  const settings = {
    forceFollowing:       GM_getValue('forceFollowing', true),       // open the Following feed instead of the algorithmic one
    hidePosts:            GM_getValue('hidePosts', true),            // hide sponsored / suggested / not-followed posts in the feed
    hideSuggestionBoxes:  GM_getValue('hideSuggestionBoxes', true),  // hide "Suggested for you" account boxes (feed + sidebar)
    blockReels:           GM_getValue('blockReels', true),           // hide Reels in the menu and send the Reels page back to the feed
    debug:                GM_getValue('debug', false),               // outline things in red instead of hiding them
  };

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

  // ---- Menu toggles ---------------------------------------------------
  function addToggle(key, label) {
    GM_registerMenuCommand(`${settings[key] ? '✅' : '⬜'} ${label}`, () => {
      GM_setValue(key, !settings[key]);
      location.reload();
    });
  }
  addToggle('forceFollowing',      'Open Following feed by default');
  addToggle('hidePosts',           'Hide suggested & sponsored posts');
  addToggle('hideSuggestionBoxes', 'Hide "Suggested for you" boxes');
  addToggle('blockReels',          'Block the Reels section');
  addToggle('debug',               'Debug mode (outline instead of hide)');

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
  redirectToFollowing();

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
  leaveReels();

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
  GM_addStyle(`
    [data-igfo-hidden="1"] { display: none !important; }
    [data-igfo-debug="1"] {
      outline: 3px solid #e11d48 !important;
      outline-offset: -3px;
      opacity: .45;
      position: relative;
    }
    [data-igfo-debug="1"]::before {
      content: "Would hide: " attr(data-igfo-reason);
      position: absolute; top: 6px; left: 6px; z-index: 99;
      background: #e11d48; color: #fff;
      font: 600 12px/1.4 system-ui, sans-serif;
      padding: 2px 8px; border-radius: 4px;
    }
  `);
  if (settings.blockReels) {
    GM_addStyle(settings.debug
      ? `:is(${REELS_LINK}) { outline: 3px solid #e11d48 !important; outline-offset: -3px; opacity: .45; }`
      : `:is(${REELS_LINK}) { display: none !important; }`);
  }

  let hiddenCount = 0;
  function hide(el, reason) {
    if (isHandled(el)) return;
    el.setAttribute(settings.debug ? 'data-igfo-debug' : 'data-igfo-hidden', '1');
    el.setAttribute('data-igfo-reason', reason);
    hiddenCount++;
    console.debug(`[IG Following Only] ${settings.debug ? 'flagged' : 'hid'} ${reason} (total ${hiddenCount})`, el);
  }
  const isHandled = (el) => el.hasAttribute('data-igfo-hidden') || el.hasAttribute('data-igfo-debug');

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
      if (findLabel(post, SPONSORED, post))      hide(post, 'sponsored');
      else if (findLabel(post, SUGGESTED, post)) hide(post, 'suggested');
      else if (findFollowButton(post, post))     hide(post, 'not followed');
    }
  }

  // "Suggested for you" account boxes: find the heading, then climb up to the
  // smallest container that also holds several Follow buttons and hide that.
  function checkSuggestionBoxes() {
    for (const heading of document.querySelectorAll('span, div, h2, h3, h4')) {
      if (heading.childElementCount !== 0) continue;
      if (!SUGGESTED.includes(norm(heading.textContent))) continue;
      if (heading.closest('article, [data-igfo-hidden], [data-igfo-debug]')) continue;

      let node = heading.parentElement;
      for (let i = 0; i < 10 && node && node !== document.body; i++, node = node.parentElement) {
        // Never hide the main feed or navigation.
        if (node.matches('main, nav, [role="main"], [role="navigation"]') || node.querySelector('article')) break;
        if (countFollowButtons(node) >= 2) { hide(node, 'suggestion box'); break; }
      }
    }
  }

  function run() {
    // Only touch the home feed, so a post a friend links you to
    // (instagram.com/p/...) or a profile you open is never hidden.
    if (!isHomeFeed()) return;
    if (settings.hidePosts) checkPosts();
    if (settings.hideSuggestionBoxes) checkSuggestionBoxes();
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
})();
