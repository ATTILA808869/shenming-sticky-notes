(() => {
  if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl || !globalThis.crypto?.randomUUID) return;
  const key = 'shenming-traffic-visitor';
  const paths = new Set(['/', '/about', '/contact', '/blog', '/categories', '/products', '/paper-art', '/games/nezha']);
  let visitor, until = 0, previousPath;

  function visitorId() {
    const now = Date.now();
    if (visitor && until > now) return visitor;
    try {
      const saved = JSON.parse(localStorage.getItem(key) || 'null');
      if (saved?.until > now && /^[0-9a-f-]{36}$/i.test(saved.id)) {
        visitor = saved.id; until = saved.until;
        return visitor;
      }
    } catch {}
    visitor = crypto.randomUUID();
    until = now + 30 * 86400000;
    try { localStorage.setItem(key, JSON.stringify({ id: visitor, until })); } catch {}
    return visitor;
  }

  function track() {
    const path = location.pathname.replace(/\/$/, '') || '/';
    if (path === previousPath || document.prerendering) return;
    const entrance = previousPath === undefined;
    previousPath = path;
    let decoded;
    try { decoded = decodeURIComponent(path); } catch { return; }
    if (!paths.has(decoded) && !/^\/(blog|categories|products)\/[\p{L}\p{N}-]+$/u.test(decoded)) return;
    let source = null;
    if (entrance && !document.referrer) source = 'direct';
    else if (entrance) {
      try {
        const ref = new URL(document.referrer);
        if (ref.hostname !== location.hostname) source = ref.hostname;
      } catch {}
    }
    fetch('/api/site-traffic', {
      method: 'POST', mode: 'same-origin', credentials: 'omit', keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: crypto.randomUUID(), visitor: visitorId(), path, source })
    }).catch(() => {});
  }

  window.trackSiteTraffic = track;
  if (document.prerendering) document.addEventListener('prerenderingchange', track, { once: true });
  else track();
})();
