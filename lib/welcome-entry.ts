export const welcomeSessionKey = "shenming:welcome-fortune";

// Run before the body is painted; the dialog takes over during hydration.
export const welcomeFirstPaint = `(() => {
  if (location.pathname !== '/' || location.hash || typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;
  try {
    const preview = ${process.env.NODE_ENV === "development"} && new URLSearchParams(location.search).get('welcome') === 'preview';
    if (!preview && sessionStorage.getItem(${JSON.stringify(welcomeSessionKey)}) === 'entered') return;
  } catch {}
  document.documentElement.setAttribute('data-welcome-first', '');
})();`;
