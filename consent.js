/*
  Cookie & storage consent for Hector's Droning Services.
  - Nothing non-essential loads until the visitor allows it.
  - The only optional third-party feature is the Cal.com booking calendar ("functional").
  - No analytics or advertising tools are used on this site.
  - The visitor's choice is stored in localStorage under "hds_consent" (strictly necessary).
*/
(function () {
  var KEY = 'hds_consent';
  var VERSION = 1;
  var MAX_AGE_DAYS = 365;
  var listeners = [];

  function read() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (!raw) return null;
      var c = JSON.parse(raw);
      if (!c || c.v !== VERSION) return null;
      if (Date.now() - c.t > MAX_AGE_DAYS * 864e5) return null;
      return c;
    } catch (e) { return null; }
  }

  var state = read();

  function save(functional) {
    state = { v: VERSION, t: Date.now(), functional: !!functional };
    try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage blocked: choice lasts for this visit */ }
    listeners.forEach(function (fn) { try { fn(state); } catch (e) {} });
    hideBanner();
  }

  window.hdsConsent = {
    get: function () { return state; },
    allows: function (cat) { return !!(state && state[cat]); },
    onChange: function (fn) { listeners.push(fn); },
    set: save,
    open: function () { openDialog(); }
  };

  /* ---------- Banner ---------- */
  var banner, dialog, lastFocus;

  function el(html) {
    var d = document.createElement('div');
    d.innerHTML = html.trim();
    return d.firstChild;
  }

  function buildBanner() {
    banner = el(
      '<section class="cc-banner" role="region" aria-label="Cookie choices">' +
        '<div class="cc-inner">' +
          '<p class="cc-text"><strong>Your choice about cookies.</strong> This site doesn’t use analytics or advertising cookies. ' +
          'The booking calendar is provided by Cal.com and only loads if you allow it, because it may store data on your device. ' +
          '<a href="cookies.html">Cookie policy</a> · <a href="privacy.html">Privacy policy</a></p>' +
          '<div class="cc-actions">' +
            '<button type="button" class="cc-btn cc-ghost" data-cc="manage">Manage choices</button>' +
            '<button type="button" class="cc-btn cc-ghost" data-cc="reject">Reject optional</button>' +
            '<button type="button" class="cc-btn" data-cc="accept">Accept all</button>' +
          '</div>' +
        '</div>' +
      '</section>'
    );
    banner.addEventListener('click', function (e) {
      var a = e.target.getAttribute && e.target.getAttribute('data-cc');
      if (a === 'accept') save(true);
      if (a === 'reject') save(false);
      if (a === 'manage') openDialog();
    });
    document.body.appendChild(banner);
  }

  function hideBanner() {
    if (banner) { banner.remove(); banner = null; }
  }

  /* ---------- Preferences dialog ---------- */
  function buildDialog() {
    dialog = el(
      '<div class="cc-modal" role="dialog" aria-modal="true" aria-labelledby="cc-title" hidden>' +
        '<div class="cc-panel">' +
          '<h2 id="cc-title">Cookie settings</h2>' +
          '<p>Choose which optional features can store or read data on your device. You can change this at any time using “Cookie settings” at the bottom of every page.</p>' +
          '<div class="cc-row">' +
            '<div><h3>Strictly necessary</h3><p>Remembers the choice you make here. This can’t be switched off.</p></div>' +
            '<span class="cc-always">Always on</span>' +
          '</div>' +
          '<div class="cc-row">' +
            '<div><h3 id="cc-fn-label">Booking calendar (Cal.com)</h3><p id="cc-fn-desc">Shows my live availability so you can book on this page. Cal.com may set cookies or use local storage to make the calendar work. Without this, you can still book on the Cal.com website or contact me directly.</p></div>' +
            '<label class="cc-switch"><input type="checkbox" id="cc-functional" aria-labelledby="cc-fn-label" aria-describedby="cc-fn-desc"><span aria-hidden="true"></span></label>' +
          '</div>' +
          '<div class="cc-row">' +
            '<div><h3>Analytics and advertising</h3><p>Not used on this website.</p></div>' +
            '<span class="cc-always">Not used</span>' +
          '</div>' +
          '<div class="cc-actions">' +
            '<button type="button" class="cc-btn cc-ghost" data-cc="reject">Reject optional</button>' +
            '<button type="button" class="cc-btn cc-ghost" data-cc="save">Save my choices</button>' +
            '<button type="button" class="cc-btn" data-cc="accept">Accept all</button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
    dialog.addEventListener('click', function (e) {
      var a = e.target.getAttribute && e.target.getAttribute('data-cc');
      if (a === 'accept') { save(true); closeDialog(); }
      if (a === 'reject') { save(false); closeDialog(); }
      if (a === 'save') { save(dialog.querySelector('#cc-functional').checked); closeDialog(); }
      if (e.target === dialog) closeDialog();
    });
    dialog.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); closeDialog(); }
      if (e.key === 'Tab') {
        var f = dialog.querySelectorAll('button, input');
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    document.body.appendChild(dialog);
  }

  function openDialog() {
    if (!dialog) buildDialog();
    lastFocus = document.activeElement;
    dialog.querySelector('#cc-functional').checked = !!(state && state.functional);
    dialog.hidden = false;
    document.documentElement.classList.add('cc-open');
    dialog.querySelector('#cc-functional').focus();
  }

  function closeDialog() {
    if (!dialog || dialog.hidden) return;
    dialog.hidden = true;
    document.documentElement.classList.remove('cc-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function init() {
    document.querySelectorAll('[data-cookie-settings]').forEach(function (b) {
      b.addEventListener('click', function (e) { e.preventDefault(); openDialog(); });
    });
    if (!state) buildBanner();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
