import { useSyncExternalStore } from 'react';

// One shared 1-second ticker for every countdown on screen. Each subscriber re-renders with the
// *real* current time, so clocks never drift and stay correct after tab sleep / refresh.
// The interval only runs while at least one component is subscribed and is cleared on unmount.
let listeners = new Set();
let timer = null;
let snapshot = Date.now();

function tick() {
  snapshot = Date.now();
  listeners.forEach((l) => l());
}

function subscribe(listener) {
  listeners.add(listener);
  if (!timer) {
    snapshot = Date.now();
    timer = setInterval(tick, 1000);
    document.addEventListener('visibilitychange', tick);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer) {
      clearInterval(timer);
      timer = null;
      document.removeEventListener('visibilitychange', tick);
    }
  };
}

export const useNow = () => useSyncExternalStore(subscribe, () => snapshot, () => snapshot);
