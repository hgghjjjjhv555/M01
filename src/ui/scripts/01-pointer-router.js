
/* One pointer coordinator for long-press recognition and safe cancellation.
   It deliberately does not implement card dragging or alter click actions. */
const PointerRouter = (() => {
  const registrations = new WeakMap();
  let active = null;
  let suppressedClick = null;
  let initialized = false;

  const eventPath = event => typeof event.composedPath === 'function' ? event.composedPath() : [event.target];
  const findRegistration = event => {
    for (const node of eventPath(event)) {
      if (node && registrations.has(node)) return { element: node, config: registrations.get(node) };
    }
    return null;
  };
  const clearSuppression = () => {
    if (!suppressedClick) return;
    clearTimeout(suppressedClick.timer);
    suppressedClick = null;
    longPressActive = false;
  };
  const releaseCapture = gesture => {
    if (!gesture || !gesture.captured) return;
    try {
      if (gesture.element.hasPointerCapture?.(gesture.pointerId)) gesture.element.releasePointerCapture(gesture.pointerId);
    } catch (_) { /* Capture may already have been released by the browser. */ }
    gesture.captured = false;
  };
  const clearActive = () => {
    const gesture = active;
    if (!gesture) return;
    active = null;
    clearTimeout(gesture.timer);
    releaseCapture(gesture);
  };
  const cancelActive = (reason = 'cancelled') => {
    const gesture = active;
    if (!gesture) return;
    const hadFired = gesture.fired;
    clearActive();
    if (hadFired) clearSuppression();
    gesture.cancelReason = reason;
  };
  const armSuppression = element => {
    clearSuppression();
    suppressedClick = { element, timer: setTimeout(clearSuppression, 900) };
    longPressActive = true;
  };
  const fire = (gesture, source) => {
    if (!gesture || active !== gesture || gesture.fired || gesture.moved) return false;
    gesture.fired = true;
    clearTimeout(gesture.timer);
    armSuppression(gesture.element);
    gesture.config.callback({
      source,
      pointerId: gesture.pointerId,
      pointerType: gesture.pointerType,
      startX: gesture.startX,
      startY: gesture.startY
    });
    return true;
  };
  const onPointerDown = event => {
    const match = findRegistration(event);
    if (suppressedClick) clearSuppression();
    if (!match || event.button !== 0 || event.isPrimary === false) return;
    if (active) cancelActive('replaced-by-new-pointer');
    const gesture = {
      element: match.element,
      config: match.config,
      pointerId: event.pointerId,
      pointerType: event.pointerType || 'unknown',
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
      fired: false,
      captured: false,
      timer: 0
    };
    active = gesture;
    if (event.isTrusted && gesture.element.setPointerCapture && Number.isFinite(event.pointerId)) {
      try {
        gesture.element.setPointerCapture(event.pointerId);
        gesture.captured = true;
      } catch (_) { /* Document-level listeners remain the fallback. */ }
    }
    gesture.timer = setTimeout(() => fire(gesture, 'timer'), gesture.config.delay);
  };
  const onPointerMove = event => {
    const gesture = active;
    if (!gesture || event.pointerId !== gesture.pointerId || gesture.moved) return;
    if (Math.hypot(event.clientX - gesture.startX, event.clientY - gesture.startY) > gesture.config.threshold) {
      gesture.moved = true;
      clearTimeout(gesture.timer);
    }
  };
  const onPointerUp = event => {
    if (active && event.pointerId === active.pointerId) clearActive();
  };
  const onPointerCancel = event => {
    if (active && event.pointerId === active.pointerId) cancelActive('pointercancel');
  };
  const onLostCapture = event => {
    if (active && event.pointerId === active.pointerId) cancelActive('lostpointercapture');
  };
  const onClickCapture = event => {
    const suppressed = suppressedClick;
    if (!suppressed || !eventPath(event).includes(suppressed.element)) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    clearSuppression();
  };
  const onContextMenu = event => {
    const match = findRegistration(event);
    if (!match) return;
    event.preventDefault();
    if (suppressedClick?.element === match.element) return;
    if (active && active.element === match.element) {
      fire(active, 'contextmenu');
    } else {
      armSuppression(match.element);
      match.config.callback({ source: 'contextmenu', pointerId: null, pointerType: 'mouse', startX: event.clientX, startY: event.clientY });
    }
  };
  const onVisibility = () => { if (document.visibilityState === 'hidden') cancelActive('document-hidden'); };
  const initialize = () => {
    if (initialized) return;
    initialized = true;
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('pointermove', onPointerMove, true);
    document.addEventListener('pointerup', onPointerUp, true);
    document.addEventListener('pointercancel', onPointerCancel, true);
    document.addEventListener('lostpointercapture', onLostCapture, true);
    document.addEventListener('click', onClickCapture, true);
    document.addEventListener('contextmenu', onContextMenu, true);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', () => cancelActive('window-blur'));
  };
  const registerLongPress = (element, callback, options = {}) => {
    if (!(element instanceof Element) || typeof callback !== 'function') throw new TypeError('PointerRouter requires an element and callback');
    initialize();
    const config = {
      callback,
      delay: Math.max(100, Number(options.delay) || 450),
      threshold: Math.max(2, Number(options.threshold) || 10)
    };
    registrations.set(element, config);
    return () => {
      registrations.delete(element);
      if (active?.element === element) cancelActive('unregistered');
      if (suppressedClick?.element === element) clearSuppression();
    };
  };
  return Object.freeze({
    registerLongPress,
    cancel: cancelActive,
    getState: () => ({ active: !!active, fired: !!active?.fired, moved: !!active?.moved, pointerId: active?.pointerId ?? null })
  });
})();

// Compatibility adapter for existing card/zone controls.
function bindLongPress(el, cb) {
  return PointerRouter.registerLongPress(el, cb, { delay: 450, threshold: 10 });
}
