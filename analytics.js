(() => {
  'use strict';
  if (location.origin !== 'https://basehc.github.io' || !/^\/(?:notes\/)?(?:index\.html)?$/.test(location.pathname)) return;
  if (navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || navigator.doNotTrack === 'yes' || window.doNotTrack === '1' || navigator.webdriver) return;
  try {
    if (localStorage.getItem('basehc.analytics.v1') === 'no') return;
  } catch { return; }
  const page = location.pathname.startsWith('/notes/') ? 'other' : 'home';
  fetch('https://basehc-readership.yinhengchuang.workers.dev/collect/' + page, {method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true, cache: 'no-store'}).catch(() => {});
})();