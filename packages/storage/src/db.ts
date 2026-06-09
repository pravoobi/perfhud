import { openDB } from 'idb';
import type { DBSchema, IDBPDatabase } from 'idb';
import type { Session } from '@perfhud/shared';

interface PerfHudDB extends DBSchema {
  sessions: {
    key: string;
    value: Session;
    indexes: { 'by-route': string; 'by-startedAt': number };
  };
}

let dbPromise: Promise<IDBPDatabase<PerfHudDB>> | null = null;

function getDB(): Promise<IDBPDatabase<PerfHudDB>> {
  if (!dbPromise) {
    dbPromise = openDB<PerfHudDB>('perfhud', 1, {
      upgrade(db) {
        const store = db.createObjectStore('sessions', { keyPath: 'id' });
        store.createIndex('by-route', 'route');
        store.createIndex('by-startedAt', 'startedAt');
      },
    });
  }
  return dbPromise;
}

export async function saveSession(session: Session): Promise<void> {
  const db = await getDB();
  await db.put('sessions', session);
}

export async function getSession(id: string): Promise<Session | undefined> {
  const db = await getDB();
  return db.get('sessions', id);
}

export async function listSessions(): Promise<Session[]> {
  const db = await getDB();
  return db.getAllFromIndex('sessions', 'by-startedAt');
}

export async function deleteSession(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('sessions', id);
}
