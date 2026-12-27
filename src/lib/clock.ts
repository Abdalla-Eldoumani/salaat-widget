// How often the clock is looked at. A computer that wakes up is right again within this time, because
// its timers go on where they stopped, as if it had not slept.
const LOOK_MS = 1_000;

// What a clock shows: the minute, and how far its zone is from UTC. Nothing in the app changes in
// between. A prayer can come in a fraction of a second after the minute, because that is how the
// library rounds, so a minute counts here from its first full second.
function face(now: Date): string {
  return `${Math.floor((now.getTime() - 1_000) / 60_000)} ${now.getTimezoneOffset()}`;
}

// Calls back when the clock no longer shows what it did at `shown`. Returns the way to stop.
export function watchClock(shown: Date, onChange: (now: Date) => void): () => void {
  const before = face(shown);

  function look() {
    const now = new Date();
    if (face(now) !== before) onChange(now);
  }

  const timer = setInterval(look, LOOK_MS);
  document.addEventListener('visibilitychange', look);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', look);
  };
}
