import { FieldValue, Firestore } from '@google-cloud/firestore';
import type { LeaveDataMap, LeaveDuration, LeaveType } from '@/types/leave';
import {
  BOT_HOLIDAYS_2027,
  EMPLOYEE_ID_SET,
  LEAVE_COLLECTION_NAME,
  MAX_REMARK_LENGTH,
  YEAR,
} from '@/constants/leaveConfig';
import { daysInMonth, isWeekend } from '@/lib/leave-utils';

const VALID_TYPES = new Set<string>(['V', 'S', 'G', 'T', 'P']);
const VALID_DURATIONS = new Set<string>(['FULL', 'AM', 'PM']);
const MAX_SSE_SUBSCRIBERS = 100;

let firestoreInstance: Firestore | null = null;

export function getServerFirestore(): Firestore {
  if (!firestoreInstance) {
    const projectId =
      process.env.GOOGLE_CLOUD_PROJECT ||
      process.env.GCLOUD_PROJECT ||
      process.env.FIRESTORE_PROJECT_ID ||
      'sr-leave-2027-app';
    const databaseId =
      process.env.FIRESTORE_DATABASE_ID || 'sr-leave-2027-db';

    firestoreInstance = new Firestore({
      projectId,
      databaseId,
    });
  }
  return firestoreInstance;
}

export function isValid2027WorkingDate(dateStr: string): boolean {
  const match = /^2027-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/.exec(dateStr);
  if (!match) return false;
  const mIdx = parseInt(match[1], 10) - 1;
  const dNum = parseInt(match[2], 10);
  if (dNum > daysInMonth(YEAR, mIdx)) return false;
  if (isWeekend(YEAR, mIdx, dNum)) return false;
  if (BOT_HOLIDAYS_2027[dateStr]) return false;
  return true;
}

export function isValidEmployeeId(empId: unknown): empId is string {
  return typeof empId === 'string' && EMPLOYEE_ID_SET.has(empId);
}

export function isValidLeaveType(val: unknown): val is LeaveType {
  return typeof val === 'string' && VALID_TYPES.has(val);
}

export function isValidDuration(val: unknown): val is LeaveDuration {
  return typeof val === 'string' && VALID_DURATIONS.has(val);
}

export function sanitizeRemark(val: unknown): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, MAX_REMARK_LENGTH);
}

export function docsToLeaveDataMap(
  docs: FirebaseFirestore.QueryDocumentSnapshot[]
): LeaveDataMap {
  const map: LeaveDataMap = {};
  for (const docSnap of docs) {
    const raw = docSnap.data();
    const empId = typeof raw.emp_id === 'string' ? raw.emp_id : '';
    const leaveDate =
      typeof raw.leave_date === 'string' ? raw.leave_date.slice(0, 10) : '';
    const leaveType = typeof raw.leave_type === 'string' ? raw.leave_type : '';
    const duration = typeof raw.duration === 'string' ? raw.duration : '';
    const remark = typeof raw.remark === 'string' ? raw.remark : '';

    if (
      !EMPLOYEE_ID_SET.has(empId) ||
      !leaveDate.startsWith(`${YEAR}-`) ||
      !VALID_TYPES.has(leaveType) ||
      !VALID_DURATIONS.has(duration)
    ) {
      continue;
    }

    if (!map[empId]) {
      map[empId] = {};
    }
    map[empId][leaveDate] = {
      id: docSnap.id,
      type: leaveType as LeaveType,
      duration: duration as LeaveDuration,
      remark,
    };
  }
  return map;
}

// ---------- SHARED SINGLETON ONSNAPSHOT BROADCASTER ----------
// Maintains at most ONE Firestore onSnapshot listener per Cloud Run instance
// regardless of how many team members are connected concurrently.
type SyncListener = {
  onData: (data: LeaveDataMap) => void;
  onError: (msg: string) => void;
};

const listeners = new Set<SyncListener>();
let sharedUnsubscribe: (() => void) | null = null;
let latestCachedData: LeaveDataMap | null = null;

function ensureSharedListener() {
  if (sharedUnsubscribe) return;
  const db = getServerFirestore();
  sharedUnsubscribe = db.collection(LEAVE_COLLECTION_NAME).onSnapshot(
    (snapshot) => {
      latestCachedData = docsToLeaveDataMap(snapshot.docs);
      for (const listener of listeners) {
        listener.onData(latestCachedData);
      }
    },
    (error) => {
      const message = error.message || 'Firestore listener error';
      for (const listener of listeners) {
        listener.onError(message);
      }
      if (sharedUnsubscribe) {
        sharedUnsubscribe();
        sharedUnsubscribe = null;
      }
      latestCachedData = null;
    }
  );
}

export function subscribeSharedLeaveStream(
  onData: (data: LeaveDataMap) => void,
  onError: (msg: string) => void
): (() => void) | null {
  if (listeners.size >= MAX_SSE_SUBSCRIBERS) {
    return null;
  }

  const entry: SyncListener = { onData, onError };
  listeners.add(entry);
  ensureSharedListener();

  if (latestCachedData) {
    onData(latestCachedData);
  }

  return () => {
    listeners.delete(entry);
    if (listeners.size === 0 && sharedUnsubscribe) {
      sharedUnsubscribe();
      sharedUnsubscribe = null;
      latestCachedData = null;
    }
  };
}

export async function fetchAllLeavesFromServer(): Promise<LeaveDataMap> {
  if (latestCachedData) return latestCachedData;
  const db = getServerFirestore();
  const snap = await db.collection(LEAVE_COLLECTION_NAME).get();
  return docsToLeaveDataMap(snap.docs);
}

export async function upsertSingleLeaveOnServer(
  empId: string,
  leaveDate: string,
  leaveType: LeaveType,
  duration: LeaveDuration,
  remark: string
): Promise<void> {
  const db = getServerFirestore();
  const docId = `${empId}_${leaveDate}`;
  await db.collection(LEAVE_COLLECTION_NAME).doc(docId).set({
    emp_id: empId,
    leave_date: leaveDate,
    leave_type: leaveType,
    duration,
    remark,
    updated_at: FieldValue.serverTimestamp(),
  });
}

export async function deleteSingleLeaveOnServer(
  empId: string,
  leaveDate: string
): Promise<void> {
  const db = getServerFirestore();
  const docId = `${empId}_${leaveDate}`;
  await db.collection(LEAVE_COLLECTION_NAME).doc(docId).delete();
}

export async function upsertBatchLeavesOnServer(
  empId: string,
  leaveDates: string[],
  leaveType: LeaveType,
  duration: LeaveDuration,
  remark: string
): Promise<void> {
  const db = getServerFirestore();
  const batch = db.batch();
  const col = db.collection(LEAVE_COLLECTION_NAME);

  for (const leaveDate of leaveDates) {
    const docId = `${empId}_${leaveDate}`;
    batch.set(col.doc(docId), {
      emp_id: empId,
      leave_date: leaveDate,
      leave_type: leaveType,
      duration,
      remark,
      updated_at: FieldValue.serverTimestamp(),
    });
  }

  await batch.commit();
}
