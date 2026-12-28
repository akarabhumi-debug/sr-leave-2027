import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  collection,
  deleteDoc,
  doc,
  getFirestore,
  onSnapshot,
  serverTimestamp,
  setDoc,
  writeBatch,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import type {
  LeaveDataMap,
  LeaveDuration,
  LeaveType,
} from '@/types/leave';
import {
  EMPLOYEE_ID_SET,
  LEAVE_COLLECTION_NAME,
  MAX_REMARK_LENGTH,
  YEAR,
} from '@/constants/leaveConfig';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() ?? '',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() ?? '',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ?? '',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() ?? '',
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim() ?? '',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim() ?? '',
};

const firebaseDatabaseId =
  process.env.NEXT_PUBLIC_FIREBASE_DATABASE_ID?.trim() ?? '';

export const isFirebaseConfigured: boolean =
  Boolean(firebaseConfig.apiKey) &&
  Boolean(firebaseConfig.projectId) &&
  Boolean(firebaseConfig.appId) &&
  !firebaseConfig.apiKey.includes('your-firebase-api-key') &&
  !firebaseConfig.projectId.includes('your-project-id');

let appInstance: FirebaseApp | null = null;
let dbInstance: Firestore | null = null;

export function getFirebaseDb(): Firestore | null {
  if (!isFirebaseConfigured) return null;
  if (!appInstance) {
    appInstance = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  }
  if (!dbInstance) {
    dbInstance = firebaseDatabaseId
      ? getFirestore(appInstance, firebaseDatabaseId)
      : getFirestore(appInstance);
  }
  return dbInstance;
}

export function buildLeaveDocId(empId: string, leaveDate: string): string {
  return `${empId}_${leaveDate}`;
}

const VALID_LEAVE_TYPES = new Set<string>(['V', 'S', 'G', 'T', 'P']);
const VALID_DURATIONS = new Set<string>(['FULL', 'AM', 'PM']);

export interface FirestoreSyncSnapshotMeta {
  fromCache: boolean;
  hasPendingWrites: boolean;
}

/**
 * Subscribe to the entire `leave_entries_2027` collection in real time.
 * Transforms Firestore docs into `leaveData[emp_id][leave_date]`.
 */
export function subscribeLeaveEntries2027(
  db: Firestore,
  onData: (data: LeaveDataMap, meta: FirestoreSyncSnapshotMeta) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const colRef = collection(db, LEAVE_COLLECTION_NAME);

  return onSnapshot(
    colRef,
    { includeMetadataChanges: true },
    (snapshot) => {
      const nextMap: LeaveDataMap = {};

      snapshot.forEach((docSnap) => {
        const raw = docSnap.data();
        const empId = typeof raw.emp_id === 'string' ? raw.emp_id : '';
        const leaveDate =
          typeof raw.leave_date === 'string'
            ? raw.leave_date.slice(0, 10)
            : '';
        const leaveType =
          typeof raw.leave_type === 'string' ? raw.leave_type : '';
        const duration = typeof raw.duration === 'string' ? raw.duration : '';
        const remark = typeof raw.remark === 'string' ? raw.remark : '';

        if (
          !EMPLOYEE_ID_SET.has(empId) ||
          !leaveDate.startsWith(`${YEAR}-`) ||
          !VALID_LEAVE_TYPES.has(leaveType) ||
          !VALID_DURATIONS.has(duration)
        ) {
          return;
        }

        if (!nextMap[empId]) {
          nextMap[empId] = {};
        }
        nextMap[empId][leaveDate] = {
          id: docSnap.id,
          type: leaveType as LeaveType,
          duration: duration as LeaveDuration,
          remark,
        };
      });

      onData(nextMap, {
        fromCache: snapshot.metadata.fromCache,
        hasPendingWrites: snapshot.metadata.hasPendingWrites,
      });
    },
    (error) => {
      onError(error);
    }
  );
}

/**
 * Single-day save using deterministic Document ID `${emp_id}_${leave_date}`.
 */
export async function saveSingleLeaveEntry(
  db: Firestore,
  currentUserId: string,
  targetEmpId: string,
  leaveDate: string,
  leaveType: LeaveType,
  duration: LeaveDuration,
  remark: string
): Promise<void> {
  if (!currentUserId || targetEmpId !== currentUserId) {
    throw new Error('Unauthorized: สามารถแก้ไขวันลาได้เฉพาะรหัสพนักงานของตนเองเท่านั้น');
  }

  const docId = buildLeaveDocId(targetEmpId, leaveDate);
  const docRef = doc(db, LEAVE_COLLECTION_NAME, docId);

  await setDoc(docRef, {
    emp_id: targetEmpId,
    leave_date: leaveDate,
    leave_type: leaveType,
    duration,
    remark: remark.trim().slice(0, MAX_REMARK_LENGTH),
    updated_at: serverTimestamp(),
  });
}

/**
 * Single-day delete using deterministic Document ID `${emp_id}_${leave_date}`.
 */
export async function deleteSingleLeaveEntry(
  db: Firestore,
  currentUserId: string,
  targetEmpId: string,
  leaveDate: string
): Promise<void> {
  if (!currentUserId || targetEmpId !== currentUserId) {
    throw new Error('Unauthorized: สามารถลบวันลาได้เฉพาะรหัสพนักงานของตนเองเท่านั้น');
  }

  const docId = buildLeaveDocId(targetEmpId, leaveDate);
  const docRef = doc(db, LEAVE_COLLECTION_NAME, docId);
  await deleteDoc(docRef);
}

/**
 * Multi-day atomic batch save using Firestore writeBatch(db).
 */
export async function saveBatchLeaveEntries(
  db: Firestore,
  currentUserId: string,
  targetEmpId: string,
  leaveDates: string[],
  leaveType: LeaveType,
  duration: LeaveDuration,
  remark: string
): Promise<void> {
  if (!currentUserId || targetEmpId !== currentUserId) {
    throw new Error('Unauthorized: สามารถลงวันหยุดได้เฉพาะรหัสพนักงานของตนเองเท่านั้น');
  }
  if (leaveDates.length === 0) return;

  const cleanRemark = remark.trim().slice(0, MAX_REMARK_LENGTH);
  const batch = writeBatch(db);

  for (const leaveDate of leaveDates) {
    const docId = buildLeaveDocId(targetEmpId, leaveDate);
    const docRef = doc(db, LEAVE_COLLECTION_NAME, docId);
    batch.set(docRef, {
      emp_id: targetEmpId,
      leave_date: leaveDate,
      leave_type: leaveType,
      duration,
      remark: cleanRemark,
      updated_at: serverTimestamp(),
    });
  }

  await batch.commit();
}
