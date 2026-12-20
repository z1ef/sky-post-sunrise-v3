// input.js — keyboard, mouse and touch, one plain state object.
// W/S pitch, A/D bank, Shift/Ctrl throttle, Space drop, B boost,
// P pause, M mute. Holding the mouse steers toward the pointer;
// touch drags do the same, a tap drops a parcel.

export function makeInput(canvas) {
  const state = {
    pitchUp: false, pitchDown: false, bankLeft: false, bankRight: false,
    throttleUp: false, throttleDown: false, boost: false,
    mousePitch: 0, mouseBank: 0,
    dropPressed: false, pausePressed: false, mutePressed: false,
    anyKey: false,
  };
  const keys = {};
  function refresh() {
    state.pitchUp = !!(keys.KeyW || keys.ArrowUp);
    state.pitchDown = !!(keys.KeyS || keys.ArrowDown);
    state.bankLeft = !!(keys.KeyA || keys.ArrowLeft);
    state.bankRight = !!(keys.KeyD || keys.ArrowRight);
    state.throttleUp = !!(keys.ShiftLeft || keys.ShiftRight || keys.KeyR);
    state.throttleDown = !!(keys.ControlLeft || keys.ControlRight || keys.KeyF);
    state.boost = !!keys.KeyB;
  }
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    keys[e.code] = true; state.anyKey = true;
    if (e.code === 'Space') state.dropPressed = true;
    if (e.code === 'KeyP') state.pausePressed = true;
    if (e.code === 'KeyM') state.mutePressed = true;
    refresh();
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; refresh(); });

  let pointerDown = false;
  function steer(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    const nx = ((clientX - r.left) / r.width) * 2 - 1;
    const ny = ((clientY - r.top) / r.height) * 2 - 1;
    state.mouseBank = Math.max(-1, Math.min(1, nx * 1.4));
    state.mousePitch = Math.max(-1, Math.min(1, -ny * 1.2));
  }
  canvas.addEventListener('mousedown', (e) => { pointerDown = true; steer(e.clientX, e.clientY); });
  window.addEventListener('mousemove', (e) => { if (pointerDown) steer(e.clientX, e.clientY); });
  window.addEventListener('mouseup', () => { pointerDown = false; state.mouseBank = 0; state.mousePitch = 0; });
  canvas.addEventListener('touchstart', (e) => { const t = e.touches[0]; steer(t.clientX, t.clientY); e.preventDefault(); }, { passive: false });
  canvas.addEventListener('touchmove', (e) => { const t = e.touches[0]; steer(t.clientX, t.clientY); e.preventDefault(); }, { passive: false });
  canvas.addEventListener('touchend', () => { state.mouseBank = 0; state.mousePitch = 0; state.dropPressed = true; });
  return state;
}

export function consumePresses(state) {
  const out = { drop: state.dropPressed, pause: state.pausePressed, mute: state.mutePressed };
  state.dropPressed = false; state.pausePressed = false; state.mutePressed = false;
  return out;
}
