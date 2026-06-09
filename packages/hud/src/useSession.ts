import { useEffect, useRef } from 'preact/hooks';
import { subscribe } from '@perfhud/transport';
import { saveSession } from '@perfhud/storage';
import type { Session, PerfEvent } from '@perfhud/shared';

function parentRoute(): string {
  try {
    return window.parent.location.pathname;
  } catch {
    return '/';
  }
}

export function useSession(): string {
  const sessionRef = useRef<Session>({
    id: crypto.randomUUID(),
    route: parentRoute(),
    startedAt: Date.now(),
    endedAt: null,
    events: [],
  });

  useEffect(() => {
    const session = sessionRef.current;

    const unsub = subscribe((event: PerfEvent) => {
      session.events.push(event);
    });

    const persist = () =>
      saveSession({ ...session, endedAt: Date.now() }).catch(() => {});

    const timer = setInterval(persist, 5_000);
    window.addEventListener('visibilitychange', persist);

    return () => {
      unsub();
      clearInterval(timer);
      window.removeEventListener('visibilitychange', persist);
      persist();
    };
  }, []);

  return sessionRef.current.id;
}
