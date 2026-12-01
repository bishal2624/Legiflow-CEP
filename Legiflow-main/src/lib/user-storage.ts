import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  where,
} from 'firebase/firestore';
import { getFirebaseDb } from '@/lib/firebase';

export interface HistoryItem {
  id: string;
  userId?: string;
  type: 'comparison' | 'analysis' | string;
  title?: string;
  textA?: string;
  textB?: string;
  documentText?: string;
  clauses?: string[];
  timestamp: any;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  severity: 'high' | 'medium' | 'safe' | 'info';
  read: boolean;
  createdAt: string;
}

const HISTORY_STORAGE_KEY = 'legiflow_history';
const NOTIFICATIONS_STORAGE_KEY = 'legiflow_notifications';
const PENDING_DOC_KEY = 'legiflow_pending_document';

export function setPendingDocumentText(text: string, title?: string): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(
      PENDING_DOC_KEY,
      JSON.stringify({ text, title: title || '' })
    );
  } catch (err) {
    console.error('Failed to store pending document:', err);
  }
}

export function consumePendingDocument(): { text: string; title?: string } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(PENDING_DOC_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(PENDING_DOC_KEY);
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.text === 'string') {
      return parsed;
    }
  } catch (err) {
    console.error('Failed to read pending document:', err);
  }
  return null;
}

export function readLocalHistory(userId?: string): HistoryItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return userId
      ? parsed.filter((item: HistoryItem) => item.userId === userId)
      : parsed;
  } catch (err) {
    console.error('Failed to parse local history:', err);
    return [];
  }
}

export function writeLocalHistoryItem(item: HistoryItem): void {
  if (typeof window === 'undefined') return;
  const existing = readLocalHistory();
  const filtered = existing.filter((x) => x.id !== item.id);
  filtered.unshift(item);
  localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(filtered.slice(0, 100)));
}

export function getTimestampMs(ts: any): number {
  if (!ts) return 0;
  if (typeof ts?.toMillis === 'function') return ts.toMillis();
  const parsed = new Date(ts).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

export async function fetchCombinedHistory(userId: string): Promise<HistoryItem[]> {
  let cloudItems: HistoryItem[] = [];
  const db = getFirebaseDb();

  if (db) {
    try {
      const q = query(
        collection(db, 'history'),
        where('userId', '==', userId),
        limit(50)
      );
      const snapshot = await getDocs(q);
      cloudItems = snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      })) as HistoryItem[];
    } catch (err) {
      console.warn('Firestore history read failed, using local storage:', err);
    }
  }

  const localItems = readLocalHistory(userId);
  const combined = new Map<string, HistoryItem>();
  cloudItems.forEach((item) => combined.set(item.id, item));
  localItems.forEach((item) => {
    if (!combined.has(item.id)) {
      combined.set(item.id, item);
    }
  });

  return Array.from(combined.values()).sort(
    (a, b) => getTimestampMs(b.timestamp) - getTimestampMs(a.timestamp)
  );
}

export async function deleteHistoryItem(id: string): Promise<void> {
  if (typeof window !== 'undefined') {
    const existing = readLocalHistory();
    localStorage.setItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify(existing.filter((item) => item.id !== id))
    );
  }

  const db = getFirebaseDb();
  if (db) {
    try {
      await deleteDoc(doc(db, 'history', id));
    } catch (err) {
      console.warn('Firestore delete failed (removed locally):', err);
    }
  }
}

const DEFAULT_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'default-1',
    title: 'High-Risk Clause Checklist',
    message:
      'Lease Agreements often contain unilateral lock-in or heavy late-fee penalties. Review them in Upload Documents.',
    severity: 'high',
    read: false,
    createdAt: '2026-04-15T10:00:00.000Z',
  },
  {
    id: 'default-2',
    title: 'Non-Compete Advisory (India)',
    message:
      'Overbroad post-termination non-compete clauses in NDAs or employment contracts may be void under Section 27 of the Indian Contract Act.',
    severity: 'medium',
    read: false,
    createdAt: '2026-04-14T10:00:00.000Z',
  },
  {
    id: 'default-3',
    title: 'LegiFlow AI Ready',
    message:
      'Upload PDF, DOCX, TXT, or scanned documents to extract clauses, assess risks, and ask questions.',
    severity: 'safe',
    read: true,
    createdAt: '2026-04-12T10:00:00.000Z',
  },
];

export function readNotifications(): NotificationItem[] {
  if (typeof window === 'undefined') return DEFAULT_NOTIFICATIONS;
  try {
    const raw = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(
        NOTIFICATIONS_STORAGE_KEY,
        JSON.stringify(DEFAULT_NOTIFICATIONS)
      );
      return DEFAULT_NOTIFICATIONS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_NOTIFICATIONS;
  } catch {
    return DEFAULT_NOTIFICATIONS;
  }
}

export function writeNotifications(items: NotificationItem[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(items));
}

export function addNotification(
  notification: Omit<NotificationItem, 'id' | 'read' | 'createdAt'>
): void {
  if (typeof window === 'undefined') return;
  const current = readNotifications();
  const next: NotificationItem = {
    ...notification,
    id: `notif-${Date.now()}`,
    read: false,
    createdAt: new Date().toISOString(),
  };
  writeNotifications([next, ...current].slice(0, 50));
}
