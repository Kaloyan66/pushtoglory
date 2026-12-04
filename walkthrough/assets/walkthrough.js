/* 3D WALKTHROUGH · the service page and the filming guide
   Header shade on scroll, the menu on narrow screens, sections that rise into view, and the demo:
   nothing of the demo flat loads until the visitor asks for it (it is about 250 MB). On a computer it opens
   in the frame on the page, with a full screen button and four rooms to jump to (buttons, the keys 1 to 4, or a
   room's name on the plan at the top); on a phone it opens as its own page, where dragging to look around does
   not fight the page's scrolling. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var all = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var DEMO = '/walkthrough/demo/';
  // where each room's button puts the visitor: a free spot of the flat's floor and the way to look (the flat's own
  // metres and angles, checked on the walk-in's floor map), and the room's floor as x0, z0, x1, z1
  var ROOMS = [
    { E: [1.2, 1.55, 0.95], yaw: -1.17, pitch: -0.06, box: [-2.5, 0.34, 2.1, 3.9] },
    { E: [-3.4, 1.55, -1.9], yaw: -0.22, pitch: -0.05, box: [-4.2, -3.0, -2.5, 4.0] },
    { E: [1.68, 1.55, -0.95], yaw: 0, pitch: -0.04, box: [0.2, -1.53, 2.6, 0.34] },
    { E: [0.74, 1.55, -1.62], yaw: 2.93, pitch: -0.15, box: [0.2, -3.1, 2.6, -1.53] }
  ];

  var head = $('.v-head');
  function onScroll() { if (head) head.classList.toggle('scrolled', window.scrollY > 24); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var burger = $('.v-burger'), nav = $('.v-nav');
  if (burger && nav) {
    burger.addEventListener('click', function () { nav.classList.toggle('open'); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) nav.classList.remove('open'); });
  }

  var items = all('.rv');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
    // anything a jump has already passed is shown at once
    setTimeout(function () { items.forEach(function (el) { if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('in'); }); }, 1200);
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  // the dot on the plan stands still for visitors who asked their device for less motion
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    all('.wt-walker animateMotion').forEach(function (m) { m.parentNode.setAttribute('transform', 'translate(1113.9 847.6)'); m.remove(); });
  }

  var stage = $('#stage'), frame = $('#frame'), start = $('#start'), bar = $('#bar'), full = $('#full');
  if (!stage) return;                                         // the guide has no demo
  var phone = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  var canFull = !!(stage.requestFullscreen || stage.webkitRequestFullscreen);
  if (full && !canFull) full.hidden = true;
  // a phone loads only what the first view needs (about 140 MB, measured); a computer the whole flat
  var size = start && start.querySelector('small');
  if (phone && size) size.textContent = 'About 140 MB. Wi-Fi is best';

  var chips = all('#rooms button'), pending = null, watch = 0;
  function iframe() { return frame.querySelector('iframe'); }
  function flat() { var f = iframe(); try { return f && f.contentWindow && f.contentWindow.__ready && f.contentWindow.__walk ? f.contentWindow : null; } catch (e) { return null; } }
  function focusFlat() { var f = iframe(); if (f) try { f.focus(); } catch (e) { /* the frame takes the keys on its first click */ } }
  function go(i) {
    var w = flat(), r = ROOMS[i];
    if (!r) return;
    if (!w) { pending = i; return; }                          // still loading: go there as soon as the flat is in
    pending = null;
    Promise.resolve(w.__walk.at(r.E, r.yaw, r.pitch)).then(function () { w.__walk.release(); }, function () {});
    mark(i);
    focusFlat();
  }
  function mark(i) { chips.forEach(function (c, k) { c.classList.toggle('on', k === i); }); }
  function where() {
    var w = flat();
    if (!w) return;
    if (pending !== null) { go(pending); return; }
    var E = w.__walk.pose.E, k = -1;
    ROOMS.forEach(function (r, i) { if (E[0] >= r.box[0] && E[0] < r.box[2] && E[2] >= r.box[1] && E[2] < r.box[3]) k = i; });
    mark(k);
  }
  function digit(e) { var m = /^Digit([1-4])$/.exec(e.code || ''); if (m && !e.ctrlKey && !e.metaKey && !e.altKey) go(+m[1] - 1); }

  function open(room) {
    if (phone) { window.location.href = DEMO; return; }
    if (typeof room === 'number') pending = room;
    if (iframe()) { if (pending !== null) where(); return; }
    var f = document.createElement('iframe');
    f.src = DEMO;
    f.title = '3D walkthrough of the demo flat';
    f.setAttribute('allow', 'fullscreen');
    f.setAttribute('allowfullscreen', '');
    frame.appendChild(f);
    frame.hidden = false;
    start.hidden = true;
    if (bar) bar.hidden = false;
    f.addEventListener('load', function () {
      focusFlat();
      try { f.contentWindow.addEventListener('keydown', digit); } catch (e) { /* another origin: no room keys */ }
    });
    if (!watch) watch = setInterval(where, 400);
  }
  if (start) start.addEventListener('click', function () { open(); });
  chips.forEach(function (c) { c.addEventListener('click', function () { go(+c.getAttribute('data-room')); }); });
  document.addEventListener('keydown', function (e) { if (iframe() && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target.tagName || ''))) digit(e); });
  // a room's name on the plan: down to the demo, started, and into that room
  all('.wt-room').forEach(function (b) {
    b.addEventListener('click', function () {
      stage.scrollIntoView({ behavior: 'smooth', block: 'center' });
      open(+b.getAttribute('data-room'));
    });
  });
  if (full) full.addEventListener('click', function () {
    var req = stage.requestFullscreen || stage.webkitRequestFullscreen;
    if (!req) return;
    var p = req.call(stage);
    if (p && p.then) p.then(focusFlat, function () {}); else setTimeout(focusFlat, 300);
  });
})();
