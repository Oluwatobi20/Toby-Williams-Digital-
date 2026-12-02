/* Toby Williams Digital: optional GA4 analytics, loaded only after consent. */
(function () {
  'use strict';
  const measurementId = 'G-F6XS8Y241T';
  const storageKey = 'twd-analytics-consent-v1';
  let consent = null;
  try { consent = localStorage.getItem(storageKey); } catch (e) {}
  let started = false;
  const advertisingKey = 'twd-advertising-consent-v1';
  const pixelId = '1261964755947143';
  let advertising = null;
  let pixelStarted = false;
  try { advertising = localStorage.getItem(advertisingKey); } catch (e) {}

  function startPixel() {
    const path = location.pathname.replace(/\.html$/, '').replace(/\/$/, '');
    if (pixelStarted || advertising !== 'accepted' || window.fbq) return;
    if (!['', '/index', '/services', '/music-marketing', '/about', '/portfolio'].includes(path)) return;
    if (location.search && [...new URLSearchParams(location.search).keys()]
      .some(key => !/^(fbclid|utm_(source|medium|campaign|content|term|id))$/.test(key))) return;
    if (location.hash || /global-talent|\/contact|\/thank-you/i.test(document.referrer)) return;
    pixelStarted = true;
    const pixel = function () {
      if (pixel.callMethod) pixel.callMethod.apply(pixel, arguments);
      else pixel.queue.push(arguments);
    };
    window.fbq = window._fbq = pixel;
    pixel.push = pixel;
    pixel.loaded = true;
    pixel.version = '2.0';
    pixel.queue = [];
    pixel('set', 'autoConfig', false, pixelId);
    pixel('init', pixelId);
    pixel('trackSingle', pixelId, 'PageView');
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(script);
  }

  function startAnalytics() {
    if (started) return;
    started = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', measurementId, { anonymize_ip: true });
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(measurementId);
    document.head.appendChild(tag);
  }

  function removeAnalyticsCookies() {
    const names = document.cookie.split(';').map(v => v.trim().split('=')[0]);
    names.forEach(name => {
      if (name === '_ga' || name.indexOf('_ga_') === 0) {
        document.cookie = name + '=; Max-Age=0; path=/; SameSite=Lax';
        document.cookie = name + '=; Max-Age=0; path=/; domain=.tobywilliamsdigital.co.uk; SameSite=Lax';
      }
    });
  }

  function saveConsent(value, ads) {
    const revokeAds = advertising === 'accepted' && ads === 'rejected';
    advertising = ads;
    try { localStorage.setItem(advertisingKey, ads); } catch (e) {}
    if (revokeAds) {
      if (pixelStarted) window.fbq('consent', 'revoke');
      for (const name of ['_fbp', '_fbc']) {
        document.cookie = name + '=; Max-Age=0; path=/';
        document.cookie = name + '=; Max-Age=0; path=/; domain=.tobywilliamsdigital.co.uk';
      }
    } else { startPixel(); }
    const previous = consent;
    consent = value;
    try { localStorage.setItem(storageKey, value); } catch (e) {}
    const banner = document.getElementById('twd-cookie-banner');
    if (banner) banner.hidden = true;
    if (value === 'accepted') { startAnalytics(); trackConfirmedEnquiry(); }
    if (value === 'rejected' && previous === 'accepted') {
      removeAnalyticsCookies();
      // Reload to stop any analytics requests already running on this page.
    }
    if (revokeAds || (value === 'rejected' && previous === 'accepted')) window.location.reload();
  }

  function showBanner() {
    let banner = document.getElementById('twd-cookie-banner');
    if (!banner) {
      banner = document.createElement('section');
      banner.id = 'twd-cookie-banner';
      banner.className = 'twd-cookie-banner';
      banner.setAttribute('aria-label', 'Optional cookie choices');
      banner.innerHTML = '<div class="twd-cookie-inner"><div><strong>Help us improve this website</strong><p>Choose whether to allow Google Analytics and Meta advertising measurement. <a href="privacy.html">Read our privacy notice</a>.</p></div><div class="twd-cookie-actions"><label><input type="checkbox" name="analytics"> Analytics</label><label><input type="checkbox" name="advertising"> Advertising</label><button type="button" class="twd-cookie-reject">Reject optional cookies</button><button type="button" class="twd-cookie-accept">Save choices</button></div></div>';
      document.body.appendChild(banner);
      banner.querySelector('.twd-cookie-reject').addEventListener('click', () => saveConsent('rejected', 'rejected'));
      banner.querySelector('.twd-cookie-accept').addEventListener('click', () => saveConsent(banner.querySelector('[name=analytics]').checked ? 'accepted' : 'rejected', banner.querySelector('[name=advertising]').checked ? 'accepted' : 'rejected'));
    }
    banner.querySelector('[name=analytics]').checked = consent === 'accepted';
    banner.querySelector('[name=advertising]').checked = advertising === 'accepted';
    banner.hidden = false;
  }

  // Record consultation intent only after the visitor has accepted analytics.
  // This measures a click to Calendly, not a completed booking.
  function trackConsultationClicks() {
    document.addEventListener('click', function (event) {
      const link = event.target.closest('a[href]');
      if (!link || consent !== 'accepted') return;
      let url;
      try { url = new URL(link.href, window.location.href); } catch (e) { return; }
      if (url.hostname === 'calendly.com' && url.pathname.indexOf('/hello-tobywilliamsdigital/') === 0) {
        startAnalytics();
        if (typeof window.gtag === 'function') {
          window.gtag('event', 'consultation_booking_click', {
            link_url: url.origin + url.pathname,
            link_text: (link.textContent || '').trim().slice(0, 100)
          });
        }
      }
    });
  }

  function trackConfirmedEnquiry() {
    if (!/^\/thank-you(?:\.html)?\/?$/.test(window.location.pathname) || consent !== 'accepted') return;
    let pending = null;
    try { pending = sessionStorage.getItem('twd-pending-enquiry'); } catch (e) {}
    if (!pending) return;
    const age = Date.now() - Number(pending);
    try { sessionStorage.removeItem('twd-pending-enquiry'); } catch (e) {}
    if (!Number.isFinite(age) || age < 0 || age > 10 * 60 * 1000) return;
    startAnalytics();
    window.gtag('event', 'generate_lead', { lead_source: 'website_contact_form' });
  }

  function init() {
    trackConsultationClicks();
    const footer = document.querySelector('.foot-bottom');
    if (footer && !document.getElementById('twd-cookie-settings')) {
      const button = document.createElement('button');
      button.id = 'twd-cookie-settings';
      button.type = 'button';
      button.className = 'twd-cookie-settings';
      button.textContent = 'Cookie settings';
      button.addEventListener('click', showBanner);
      footer.appendChild(button);
    }
    if (consent === 'accepted') { startAnalytics(); trackConfirmedEnquiry(); }
    startPixel();
    if (consent === null || advertising === null) showBanner();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
