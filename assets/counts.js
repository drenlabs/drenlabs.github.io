// Aggregate counts only. No browser storage, identifiers or page URLs in the payload.
(() => {
  const site = 'https://drenlabs.github.io';
  if (location.origin !== site || window.top !== window || typeof fetch !== 'function') return;
  const endpoint = document.currentScript?.dataset.endpoint;
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint)) return;

  const view = new Map([
    ['/', 'view_home'],
    ['/index.html', 'view_home'],
    ['/assets/documentation.html', 'view_docs'],
    ['/assets/roadmap.html', 'view_roadmap'],
    ['/when-pupils-become-teachers.html', 'view_pupils'],
    ['/assets/bounded-rsi.html', 'view_rsi'],
    ['/captions.html', 'view_captions'],
  ]).get(location.pathname);
  if (!view) return;

  const optedOut = () => navigator.globalPrivacyControl ||
    [navigator.doNotTrack, navigator.msDoNotTrack, window.doNotTrack].some(v => /^(1|yes|true)$/i.test(v));
  if (optedOut()) return;

  async function count(code) {
    if (!code || optedOut()) return;
    try {
      await fetch(endpoint, {
        method: 'POST', mode: 'no-cors', redirect: 'follow', credentials: 'omit',
        referrerPolicy: 'no-referrer', keepalive: true,
        headers: {'Content-Type': 'text/plain'}, body: code,
      });
    } catch {
      // Offline and blocked requests must never interrupt navigation or downloads.
    }
  }

  function isEntry() {
    const nav = window.performance?.getEntriesByType?.('navigation')[0];
    if (nav?.type !== 'navigate') return false;
    if (!document.referrer) return true;
    try {
      return new URL(document.referrer).origin !== site;
    } catch {
      return false;
    }
  }

  function downloadClick(event) {
    if (!event.isTrusted || event.defaultPrevented || event.button !== 0) return;
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    let archive;
    if (link.origin === site) {
      archive = /^\/downloads\/DREN-\d+\.\d+\.\d+-(.+)$/.exec(link.pathname);
    } else if (link.origin === 'https://github.com') {
      archive = /^\/drenlabs\/drenlabs\.github\.io\/releases\/download\/[\w.-]+\/DREN-\d+\.\d+\.\d+-(.+)$/.exec(link.pathname);
    }
    if (!archive) return;
    count(new Map([
      ['windows-x64.zip', 'click_windows'], ['macos.zip', 'click_macos'],
      ['linux-x86_64.tar.gz', 'click_linux'], ['source.zip', 'click_source'],
    ]).get(archive[1]));
  }

  function onVisible() {
    if (document.prerendering || document.visibilityState !== 'visible') return;
    document.removeEventListener('visibilitychange', onVisible);
    document.removeEventListener('prerenderingchange', onVisible);
    count(view);
    if (isEntry()) count('entry');
    window.addEventListener('click', downloadClick, {passive: true});
    const copies = new Map([['windows', 'copy_windows'], ['macos', 'copy_macos'], ['linux', 'copy_linux']]);
    document.addEventListener('dren:install-copy', event => count(copies.get(event.detail)));
  }
  document.addEventListener('visibilitychange', onVisible);
  document.addEventListener('prerenderingchange', onVisible);
  onVisible();
})();
