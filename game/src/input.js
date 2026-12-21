// Keyboard and pointer input: bank, pitch, boost and brake.
export function createInput(canvas, onStart) {
  const keys = {};
  const input = { bank: 0, pitch: 0, boost: false, brake: false, pointer: null };
  addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.code === 'Enter' || e.code === 'Space') onStart();
  });
  addEventListener('keyup', (e) => { keys[e.code] = false; });
  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: (cx - r.left) / r.width * 2 - 1, y: (cy - r.top) / r.height * 2 - 1 };
  };
  canvas.addEventListener('mousemove', (e) => { input.pointer = pos(e); });
  canvas.addEventListener('mouseleave', () => { input.pointer = null; });
  canvas.addEventListener('touchstart', (e) => { input.pointer = pos(e); e.preventDefault(); }, { passive: false });
  canvas.addEventListener('touchmove', (e) => { input.pointer = pos(e); e.preventDefault(); }, { passive: false });
  canvas.addEventListener('touchend', () => { input.pointer = null; });
  input.poll = () => {
    input.bank = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
    input.pitch = (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0);
    if (input.pointer && Math.abs(input.pointer.x) > 0.08) input.bank = Math.max(-1, Math.min(1, input.pointer.x * 1.6));
    if (input.pointer && Math.abs(input.pointer.y) > 0.08) input.pitch = Math.max(-1, Math.min(1, -input.pointer.y * 1.6));
    input.boost = !!(keys.ShiftLeft || keys.ShiftRight);
    input.brake = !!keys.Space;
    return input;
  };
  return input;
}
