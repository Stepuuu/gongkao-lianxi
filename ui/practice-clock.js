// Count active reading time. The running clock is scoped to this tab and question.
let cleanup = null;
export function stopPracticeClock() {
  cleanup?.();
  cleanup = null;
}
export function formatTime(ms) {
  const seconds = Math.floor(ms / 1000);
  return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
}
export function startPracticeClock(container, key) {
  stopPracticeClock();
  const storageKey = 'yanxi.clock.' + key;
  let elapsed = 0,
    paused = false;
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    if (Number.isFinite(saved?.elapsed) && saved.elapsed >= 0) {
      elapsed = saved.elapsed;
      paused = saved.paused === true;
    }
  } catch {}
  let start = null;
  const reading = () => Math.round(elapsed + (start === null ? 0 : performance.now() - start));
  const display = container.querySelector('time'),
    button = container.querySelector('button');
  function refresh() {
    display.textContent = formatTime(reading());
    button.textContent = paused ? '继续计时' : '暂停计时';
    button.setAttribute('aria-pressed', String(paused));
  }
  function checkpoint() {
    elapsed = reading();
    start = null;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({ elapsed, paused }));
    } catch {}
  }
  function sync() {
    checkpoint();
    if (!paused && !document.hidden) start = performance.now();
    refresh();
  }
  button.onclick = () => {
    paused = !paused;
    sync();
  };
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', checkpoint);
  window.addEventListener('pageshow', sync);
  const tick = setInterval(refresh, 300);
  sync();
  cleanup = () => {
    checkpoint();
    clearInterval(tick);
    document.removeEventListener('visibilitychange', sync);
    window.removeEventListener('pagehide', checkpoint);
    window.removeEventListener('pageshow', sync);
  };
  return () => {
    const ms = reading();
    stopPracticeClock();
    try {
      sessionStorage.removeItem(storageKey);
    } catch {}
    return ms;
  };
}
