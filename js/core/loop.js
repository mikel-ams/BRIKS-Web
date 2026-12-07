// Fixed-step simulation with an idempotent cancellation handle.
export function loop(update, draw, active = () => true) {
  let last = null,
    acc = 0,
    running = true,
    frameId;
  const step = 1 / 120;
  function frame(t) {
    if (!running) return;
    if (!active()) {
      last = null;
      acc = 0;
      frameId = requestAnimationFrame(frame);
      return;
    }
    const dt =
      last === null ? 0 : Math.max(0, Math.min(0.05, (t - last) / 1000));
    last = t;
    acc += dt;
    while (running && acc >= step) {
      update(step);
      acc -= step;
    }
    if (!running) return;
    draw(dt, t);
    if (running) frameId = requestAnimationFrame(frame);
  }
  frameId = requestAnimationFrame(frame);
  const stop = () => {
    if (!running) return;
    running = false;
    cancelAnimationFrame(frameId);
    last = null;
    acc = 0;
  };
  stop.resetClock = () => {
    last = null;
    acc = 0;
  };
  return stop;
}
