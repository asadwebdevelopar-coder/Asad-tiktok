import {
  ChatConversation,
  CommentItem,
  CreatorProfile,
  NotificationItem,
  ThemeMode,
  VideoPost,
} from '../types/app';

const DB_NAME = 'tiktok_app_persistent_db';
const DB_VERSION = 1;
const MEDIA_STORE = 'media_blobs';
const STATE_STORE = 'app_state';
const STATE_KEY = 'snapshot_v1';

export interface PersistedAppState {
  isLoggedIn: boolean;
  currentUser: CreatorProfile;
  creators: CreatorProfile[];
  followersList: CreatorProfile[];
  videos: VideoPost[];
  comments: CommentItem[];
  notifications: NotificationItem[];
  conversations: ChatConversation[];
  themeMode: ThemeMode;
  language: string;
  linkedAccounts?: CreatorProfile[];
  savedAt: number;
}

const blobUrlCache = new Map<string, { url: string; mimeType: string }>();
const pendingBlobWrites = new Map<string, Promise<void>>();
let dbPromise: Promise<IDBDatabase> | null = null;

export async function requestDurableStorage(): Promise<void> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      await navigator.storage.persist();
    }
  } catch {
    // ignore if unsupported
  }
}

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB unavailable'));
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(MEDIA_STORE)) {
        db.createObjectStore(MEDIA_STORE);
      }
      if (!db.objectStoreNames.contains(STATE_STORE)) {
        db.createObjectStore(STATE_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error);
    };
  });

  return dbPromise;
}

export function saveMediaBlob(id: string, blob: Blob, existingUrl?: string): Promise<void> {
  if (existingUrl) {
    blobUrlCache.set(id, { url: existingUrl, mimeType: blob.type || '' });
  }
  const writePromise = (async () => {
    try {
      const db = await openDatabase();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(MEDIA_STORE, 'readwrite');
        tx.objectStore(MEDIA_STORE).put(blob, id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // Ignore IndexedDB quota/availability errors gracefully
    } finally {
      pendingBlobWrites.delete(id);
    }
  })();
  pendingBlobWrites.set(id, writePromise);
  return writePromise;
}

export async function awaitPendingMediaWrites(ids: (string | undefined)[]): Promise<void> {
  const promises = ids
    .filter((id): id is string => Boolean(id))
    .map((id) => pendingBlobWrites.get(id))
    .filter((p): p is Promise<void> => Boolean(p));
  if (promises.length > 0) {
    await Promise.all(promises);
  }
}

export async function getMediaBlobInfo(
  id: string
): Promise<{ url: string; mimeType: string } | undefined> {
  const cached = blobUrlCache.get(id);
  if (cached) return cached;

  try {
    const db = await openDatabase();
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE, 'readonly');
      const req = tx.objectStore(MEDIA_STORE).get(id);
      req.onsuccess = () => resolve(req.result as Blob | undefined);
      req.onerror = () => reject(req.error);
    });
    if (blob instanceof Blob) {
      const url = URL.createObjectURL(blob);
      const info = { url, mimeType: blob.type || '' };
      blobUrlCache.set(id, info);
      return info;
    }
  } catch {
    // Ignore errors
  }
  return undefined;
}

export async function getMediaBlobUrl(id: string): Promise<string | undefined> {
  const info = await getMediaBlobInfo(id);
  return info?.url;
}

export async function deleteMediaBlob(id: string): Promise<void> {
  const cached = blobUrlCache.get(id);
  if (cached) {
    try {
      URL.revokeObjectURL(cached.url);
    } catch {
      // ignore
    }
    blobUrlCache.delete(id);
  }
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE, 'readwrite');
      tx.objectStore(MEDIA_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

function sanitizeVideoForStorage(v: VideoPost): VideoPost {
  if (!v.blobRef) return v;
  return {
    ...v,
    videoUrl: v.videoUrl?.startsWith('blob:') ? undefined : v.videoUrl,
    imageUrl: v.imageUrl?.startsWith('blob:') ? undefined : v.imageUrl,
  };
}

export function sanitizeUserForStorage(u: CreatorProfile): CreatorProfile {
  if (!u.avatarBlobRef) return u;
  return {
    ...u,
    avatarImage: u.avatarImage?.startsWith('blob:') ? undefined : u.avatarImage,
  };
}

export async function saveAppState(state: PersistedAppState): Promise<void> {
  try {
    const db = await openDatabase();
    const cleanState: PersistedAppState = {
      ...state,
      currentUser: sanitizeUserForStorage(state.currentUser),
      linkedAccounts: state.linkedAccounts?.map(sanitizeUserForStorage),
      videos: state.videos.map(sanitizeVideoForStorage),
    };
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STATE_STORE, 'readwrite');
      tx.objectStore(STATE_STORE).put(cleanState, STATE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore storage errors
  }
}

export async function loadAppState(): Promise<PersistedAppState | null> {
  try {
    const db = await openDatabase();
    const data = await new Promise<PersistedAppState | undefined>((resolve, reject) => {
      const tx = db.transaction(STATE_STORE, 'readonly');
      const req = tx.objectStore(STATE_STORE).get(STATE_KEY);
      req.onsuccess = () => resolve(req.result as PersistedAppState | undefined);
      req.onerror = () => reject(req.error);
    });
    return data || null;
  } catch {
    return null;
  }
}
