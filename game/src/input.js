// Mouse and keyboard: every gesture becomes an event in one queue, which the
// game loop drains once a frame, so nothing is ever missed or double-counted.
export function attachControls(canvas) {
  const queue = [];
  let px = 640;
  let py = 360;
  let inside = false;

  function toCanvas(event) {
    const box = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) / box.width) * canvas.width,
      y: ((event.clientY - box.top) / box.height) * canvas.height,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toCanvas(event);
    px = p.x;
    py = p.y;
    inside = true;
  });
  canvas.addEventListener('pointerleave', () => { inside = false; });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toCanvas(event);
    px = p.x;
    py = p.y;
    inside = true;
    queue.push({ type: 'tap', x: p.x, y: p.y });
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'enter') {
      queue.push({ type: 'key', key: 'confirm' });
      event.preventDefault();
    } else if (key === 'e') queue.push({ type: 'key', key: 'sleep' });
    else if (key === 'p' || key === 'escape') queue.push({ type: 'key', key: 'pause' });
    else if (key === 'm') queue.push({ type: 'key', key: 'mute' });
    else if (key === 'w') queue.push({ type: 'key', key: 'soak' });
    else if (key === 'h') queue.push({ type: 'key', key: 'pick' });
    else if (key === 't') queue.push({ type: 'key', key: 'sow' });
    else if (key === 'c') queue.push({ type: 'key', key: 'feed' });
    else if (key >= '1' && key <= '5') queue.push({ type: 'key', key: `seed${key}` });
  });

  return {
    drain() {
      return queue.splice(0, queue.length);
    },
    pointer() {
      return { x: px, y: py, inside };
    },
  };
}
