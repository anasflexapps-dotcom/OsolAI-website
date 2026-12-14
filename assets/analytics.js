/* Osol AI: Google Analytics 4 (G-GGMF7MY1JE)
   - Google's script loads on the visitor's first interaction, or after 4 seconds,
     so it never slows down the first screen.
   - Events sent:
       book_audit_click  a "Book a free (funnel) audit" button or link was clicked
       generate_lead     a Calendly booking was completed (main conversion)
       calendly_time_selected  a visitor picked a time in Calendly
       phone_click / email_click  tel: or mailto: link clicked
*/
(function () {
  'use strict';
  var ID = 'G-GGMF7MY1JE';
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;
  gtag('js', new Date());
  gtag('config', ID);

  var loaded = false;
  function load() {
    if (loaded) return; loaded = true;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(s);
    ['scroll', 'pointerdown', 'keydown', 'touchstart'].forEach(function (t) { removeEventListener(t, load, true); });
  }
  ['scroll', 'pointerdown', 'keydown', 'touchstart'].forEach(function (t) { addEventListener(t, load, { capture: true, passive: true }); });
  addEventListener('load', function () { setTimeout(load, 4000); });

  function where(el) {
    var sec = el.closest('section, header, footer, .sticky-cta, .mnav');
    if (!sec) return 'page';
    return sec.id || (sec.className && String(sec.className).split(' ')[0]) || sec.tagName.toLowerCase();
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    var text = (a.textContent || '').replace(/\s+/g, ' ').trim();
    if (href.indexOf('tel:') === 0) {
      gtag('event', 'phone_click', { link_location: where(a) });
    } else if (href.indexOf('mailto:') === 0) {
      gtag('event', 'email_click', { link_location: where(a) });
    } else if (/#audit$/.test(href) || /book a free/i.test(text)) {
      gtag('event', 'book_audit_click', { link_location: where(a), link_text: text.slice(0, 60) });
    }
  }, true);

  /* Calendly tells the page what happens inside its booking widget */
  addEventListener('message', function (e) {
    if (!/(^|\.)calendly\.com$/.test((e.origin || '').replace(/^https?:\/\//, ''))) return;
    var ev = e.data && e.data.event;
    if (ev === 'calendly.event_scheduled') {
      gtag('event', 'generate_lead', { method: 'calendly', form_name: 'free_funnel_audit' });
    } else if (ev === 'calendly.date_and_time_selected') {
      gtag('event', 'calendly_time_selected');
    }
  });
})();
