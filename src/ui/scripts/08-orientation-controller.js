
/*
 * MTG ENDLESS orientation controller
 * Owns the persisted orientation preference, native lock attempt, and CSS fallback frame.
 * It does not own screen navigation, duel state, or card interactions.
 */
(() => {
  'use strict';

  const app = document.getElementById('app');
  if (!app) return;

  const VALID = new Set(['landscape', 'portrait', 'auto']);
  let pendingFrame = 0;
  let lastFrameState = '';

  function normalize(value) {
    return VALID.has(value) ? value : 'landscape';
  }

  function readViewport() {
    const vv = window.visualViewport;
    const width = Math.round(vv?.width || document.documentElement.clientWidth || window.innerWidth || 1);
    const height = Math.round(vv?.height || document.documentElement.clientHeight || window.innerHeight || 1);
    return { width, height };
  }

  function computeFrame(preference) {
    const viewport = readViewport();
    const actual = viewport.width >= viewport.height ? 'landscape' : 'portrait';
    // Never rotate the document with CSS: layout follows the real viewport.
    const target = actual;
    const rotated = false;
    return { preference, actual, target, rotated, viewport };
  }

  function apply(preference = settings.orient || 'landscape') {
    const mode = normalize(preference);
    const frame = computeFrame(mode);

    app.dataset.orientationMode = mode;
    app.dataset.layoutOrientation = frame.target;
    app.classList.toggle('orientation-rotated-landscape', frame.rotated && frame.target === 'landscape');
    app.classList.toggle('orientation-rotated-portrait', frame.rotated && frame.target === 'portrait');

    document.querySelectorAll('[data-orient]').forEach((select) => {
      if (select.value !== mode) select.value = mode;
    });

    const signature = `${mode}:${frame.actual}:${frame.target}:${frame.rotated}:${frame.viewport.width}x${frame.viewport.height}`;
    if (signature !== lastFrameState) {
      lastFrameState = signature;
      window.dispatchEvent(new CustomEvent('mtg:orientation-layout', { detail: frame }));
    }

    return frame;
  }

  async function requestNativeOrientation(mode) {
    if (mode === 'auto') {
      try { window.screen?.orientation?.unlock?.(); } catch (_) {}
      return false;
    }

    // requestFullscreen must be initiated by the select's direct user action.
    let fullscreenReady = !!document.fullscreenElement;
    if (!fullscreenReady && document.documentElement.requestFullscreen) {
      try {
        await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
        fullscreenReady = !!document.fullscreenElement;
      } catch (_) {
        fullscreenReady = false;
      }
    }

    try {
      const orientation = window.screen?.orientation;
      if (orientation?.lock) {
        await orientation.lock(mode);
        return true;
      }
    } catch (_) {
      // The CSS frame below is the supported fallback when the browser denies native locking.
    }
    return false;
  }

  async function setPreference(value) {
    const mode = normalize(value);
    settings.orient = mode;
    saveState();
    apply(mode);

    const locked = await requestNativeOrientation(mode);
    // Native locking may resize the viewport asynchronously; always recalculate from the real frame.
    scheduleApply();

    if (!locked && mode !== 'auto') {
      const frame = apply(mode);
      if (frame.actual !== mode) {
        showToast(mode === 'landscape' ? 'يرجى تدوير الجهاز إلى الوضع الأفقي.' : 'يرجى تدوير الجهاز إلى الوضع العمودي.');
      }
    }
    return { mode, locked, frame: apply(mode) };
  }

  function scheduleApply() {
    cancelAnimationFrame(pendingFrame);
    pendingFrame = requestAnimationFrame(() => apply(settings.orient || 'landscape'));
  }

  document.querySelectorAll('[data-orient]').forEach((select) => {
    select.addEventListener('change', (event) => {
      void setPreference(event.currentTarget.value);
    });
  });

  window.addEventListener('resize', scheduleApply, { passive: true });
  window.addEventListener('orientationchange', scheduleApply, { passive: true });
  window.addEventListener('fullscreenchange', scheduleApply, { passive: true });
  window.visualViewport?.addEventListener('resize', scheduleApply, { passive: true });
  window.screen?.orientation?.addEventListener?.('change', scheduleApply);

  window.MTGOrientation = Object.freeze({
    apply,
    setPreference,
    computeFrame,
    getState: () => computeFrame(normalize(settings.orient || 'landscape')),
  });

  // New installs and old saves without an orientation setting both start in landscape.
  settings.orient = normalize(settings.orient || 'landscape');
  apply(settings.orient);
})();
