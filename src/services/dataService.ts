import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  type DocumentData,
} from 'firebase/firestore';
import { DEPARTMENTS } from '../auth/departments';
import type { DepartmentId } from '../auth/types';
import { db } from '../firebase';
import type {
  CitizenProfile,
  Complaint,
  ComplaintSeverity,
  ComplaintStatus,
  DataAdapter,
  MunicipalOfficer,
} from './types';

const ISSUES_COLLECTION = 'issues';
const OFFICERS_COLLECTION = 'officers';

function normalizeDepartmentId(raw: unknown): DepartmentId {
  const val = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (val.includes('water') || val.includes('drain') || val.includes('pipe')) return 'water';
  if (val.includes('elec') || val.includes('power') || val.includes('light')) return 'electricity';
  if (val.includes('sanit') || val.includes('waste') || val.includes('clean') || val.includes('garbage')) {
    return 'sanitation';
  }
  return 'road';
}

function inferDepartmentFromCategory(category: string, description = ''): DepartmentId {
  const text = `${category} ${description}`.toLowerCase();
  if (
    text.includes('water') ||
    text.includes('drain') ||
    text.includes('flood') ||
    text.includes('pipe') ||
    text.includes('leak') ||
    text.includes('sewage')
  ) {
    return 'water';
  }
  if (
    text.includes('light') ||
    text.includes('elec') ||
    text.includes('wire') ||
    text.includes('power') ||
    text.includes('pole') ||
    text.includes('transformer')
  ) {
    return 'electricity';
  }
  if (
    text.includes('garbage') ||
    text.includes('waste') ||
    text.includes('sanit') ||
    text.includes('trash') ||
    text.includes('dump') ||
    text.includes('clean') ||
    text.includes('bin')
  ) {
    return 'sanitation';
  }
  return 'road';
}

function normalizeStatus(raw: unknown): ComplaintStatus {
  const val = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (val === 'in progress' || val === 'in_progress' || val === 'inprogress') return 'In Progress';
  if (val === 'resolved' || val === 'completed' || val === 'closed') return 'Resolved';
  if (val === 'rejected' || val === 'declined') return 'Rejected';
  return 'Pending';
}

function normalizeSeverity(raw: unknown): ComplaintSeverity {
  const val = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (val === 'critical') return 'Critical';
  if (val === 'high') return 'High';
  if (val === 'low') return 'Low';
  return 'Medium';
}

function parseTimestamp(raw: unknown): { formatted: string; ms: number } {
  if (!raw) return { formatted: 'N/A', ms: 0 };

  let date: Date | null = null;
  if (raw instanceof Timestamp) {
    date = raw.toDate();
  } else if (typeof raw === 'object' && raw !== null && 'seconds' in raw) {
    const secs = Number((raw as { seconds: unknown }).seconds);
    if (!Number.isNaN(secs)) date = new Date(secs * 1000);
  } else if (typeof raw === 'number') {
    date = new Date(raw);
  } else if (typeof raw === 'string') {
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) date = parsed;
  }

  if (!date || Number.isNaN(date.getTime())) {
    return { formatted: typeof raw === 'string' ? raw : 'N/A', ms: 0 };
  }

  return {
    formatted: date.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
    ms: date.getTime(),
  };
}

function extractCoordinates(data: DocumentData): {
  latitude: number | null;
  longitude: number | null;
  gps: string;
} {
  const lat = typeof data.latitude === 'number' ? data.latitude : Number(data.latitude);
  const lng = typeof data.longitude === 'number' ? data.longitude : Number(data.longitude);

  if (
    data.latitude !== undefined &&
    data.longitude !== undefined &&
    !Number.isNaN(lat) &&
    !Number.isNaN(lng) &&
    (lat !== 0 || lng !== 0)
  ) {
    return {
      latitude: lat,
      longitude: lng,
      gps: `${lat.toFixed(5)}°, ${lng.toFixed(5)}°`,
    };
  }

  return {
    latitude: null,
    longitude: null,
    gps: 'GPS unavailable',
  };
}

function extractMedia(data: DocumentData): {
  mediaUrl: string | null;
  mediaType: 'image' | 'video' | null;
} {
  const rawType = typeof data.mediaType === 'string' ? data.mediaType.trim().toLowerCase() : '';
  const url = typeof data.mediaUrl === 'string' && data.mediaUrl.trim() ? data.mediaUrl.trim() : null;
  const base64 =
    typeof data.mediaBase64 === 'string' && data.mediaBase64.trim() ? data.mediaBase64.trim() : null;

  if (url) {
    const isVideo =
      rawType.includes('video') || /\.(mp4|webm|mov|mkv)(\?|$)/i.test(url);
    return { mediaUrl: url, mediaType: isVideo ? 'video' : 'image' };
  }

  if (base64) {
    const isVideo = rawType.includes('video');
    const resolvedDataUri = base64.startsWith('data:')
      ? base64
      : `data:${isVideo ? 'video/mp4' : 'image/jpeg'};base64,${base64}`;
    return { mediaUrl: resolvedDataUri, mediaType: isVideo ? 'video' : 'image' };
  }

  return { mediaUrl: null, mediaType: null };
}

function mapIssueDoc(docId: string, data: DocumentData): Complaint {
  const category =
    (typeof data.category === 'string' && data.category.trim()) ||
    'General Civic Issue';
  const description =
    (typeof data.description === 'string' && data.description.trim()) ||
    'No description provided.';

  const hasExplicitDepartment =
    typeof data.departmentId === 'string' && data.departmentId.trim().length > 0;
  const departmentId = hasExplicitDepartment
    ? normalizeDepartmentId(data.departmentId)
    : inferDepartmentFromCategory(category, description);

  const submitted = parseTimestamp(data.createdAt);
  const updated = parseTimestamp(data.updatedAt);
  const coords = extractCoordinates(data);
  const media = extractMedia(data);

  const complaintId =
    (typeof data.complaintId === 'string' && data.complaintId.trim()) || docId;
  const userId = typeof data.userId === 'string' ? data.userId.trim() : '';
  const userEmail = typeof data.userEmail === 'string' ? data.userEmail.trim() : '';
  const reporterPhone =
    (typeof data.phoneNumber === 'string' && data.phoneNumber.trim()) ||
    (typeof data.phone === 'string' && data.phone.trim()) ||
    (typeof data.mobile === 'string' && data.mobile.trim()) ||
    null;
  const address = typeof data.address === 'string' ? data.address.trim() : '';
  const updatedBy =
    typeof data.updatedBy === 'string' && data.updatedBy.trim()
      ? data.updatedBy.trim()
      : null;
  const rejectionReason =
    typeof data.rejectionReason === 'string' && data.rejectionReason.trim()
      ? data.rejectionReason.trim()
      : null;

  return {
    docId,
    id: complaintId,
    title: category,
    category,
    description,
    mediaUrl: media.mediaUrl,
    mediaType: media.mediaType,
    departmentId,
    departmentLabel: DEPARTMENTS[departmentId].name,
    hasExplicitDepartment,
    location: address || (coords.latitude !== null ? coords.gps : 'Address not provided'),
    gps: coords.gps,
    latitude: coords.latitude,
    longitude: coords.longitude,
    userId,
    userEmail,
    reporterPhone,
    reportedBy: userEmail || userId || 'Citizen',
    submittedAt: submitted.formatted,
    submittedAtMs: submitted.ms,
    updatedAt: data.updatedAt ? updated.formatted : null,
    updatedBy,
    rejectionReason,
    status: normalizeStatus(data.status),
    severity: normalizeSeverity(data.severity),
  };
}

function sortByNewest(complaints: Complaint[]): Complaint[] {
  return [...complaints].sort((a, b) => b.submittedAtMs - a.submittedAtMs);
}

function filterByDepartment(
  items: Complaint[],
  departmentId?: DepartmentId | null
): Complaint[] {
  if (!departmentId) return items;
  return items.filter((item) => item.departmentId === departmentId);
}

const firestoreDataAdapter: DataAdapter = {
  async fetchComplaints(departmentId?: DepartmentId | null): Promise<Complaint[]> {
    try {
      const q = query(collection(db, ISSUES_COLLECTION));
      const snapshot = await getDocs(q);
      const mapped = snapshot.docs.map((d) => mapIssueDoc(d.id, d.data()));
      const scoped = filterByDepartment(mapped, departmentId);
      console.info(
        `[NagarSetu] Fetched ${snapshot.size} issue(s) from '${ISSUES_COLLECTION}' (visible for scope '${departmentId ?? 'all'}': ${scoped.length}).`
      );
      return sortByNewest(scoped);
    } catch (err) {
      console.error(`[NagarSetu] Error fetching '${ISSUES_COLLECTION}':`, err);
      throw err;
    }
  },

  subscribeToComplaints(
    departmentId: DepartmentId | null,
    onData: (complaints: Complaint[]) => void,
    onError: (error: Error) => void
  ): () => void {
    const q = query(collection(db, ISSUES_COLLECTION));
    return onSnapshot(
      q,
      (snapshot) => {
        const mapped = snapshot.docs.map((d) => mapIssueDoc(d.id, d.data()));
        const scoped = filterByDepartment(mapped, departmentId);
        console.info(
          `[NagarSetu] Realtime snapshot on '${ISSUES_COLLECTION}': ${snapshot.size} total, ${scoped.length} matching scope '${departmentId ?? 'all'}'.`
        );
        onData(sortByNewest(scoped));
      },
      (err) => {
        console.error(`[NagarSetu] Firestore subscription error on '${ISSUES_COLLECTION}':`, err);
        onError(err);
      }
    );
  },

  subscribeToIssue(
    docId: string,
    onData: (complaint: Complaint | null) => void,
    onError: (error: Error) => void
  ): () => void {
    const ref = doc(db, ISSUES_COLLECTION, docId);
    return onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) {
          onData(null);
          return;
        }
        onData(mapIssueDoc(snap.id, snap.data()));
      },
      (err) => {
        console.error(`[NagarSetu] Firestore subscription error on '${ISSUES_COLLECTION}/${docId}':`, err);
        onError(err);
      }
    );
  },

  async fetchCitizenProfile(userId: string): Promise<CitizenProfile | null> {
    if (!userId) return null;
    try {
      const snap = await getDoc(doc(db, 'users', userId));
      if (!snap.exists()) return null;
      const d = snap.data();
      const name =
        (typeof d.fullName === 'string' && d.fullName.trim()) ||
        (typeof d.name === 'string' && d.name.trim()) ||
        (typeof d.displayName === 'string' && d.displayName.trim()) ||
        null;
      const username =
        (typeof d.username === 'string' && d.username.trim()) || null;
      const email =
        (typeof d.email === 'string' && d.email.trim()) || null;
      const phoneNumber =
        (typeof d.phoneNumber === 'string' && d.phoneNumber.trim()) ||
        (typeof d.phone === 'string' && d.phone.trim()) ||
        (typeof d.mobile === 'string' && d.mobile.trim()) ||
        (typeof d.contactNumber === 'string' && d.contactNumber.trim()) ||
        null;
      return { uid: userId, name, username, email, phoneNumber };
    } catch (err) {
      console.warn(`[NagarSetu] Could not fetch citizen profile users/${userId}:`, err);
      return null;
    }
  },

  async fetchOfficers(): Promise<MunicipalOfficer[]> {
    try {
      const snapshot = await getDocs(collection(db, OFFICERS_COLLECTION));
      return snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name ?? 'Officer'),
          badgeId: String(data.badgeId ?? d.id),
          email: String(data.email ?? ''),
          departmentId: normalizeDepartmentId(data.departmentId ?? data.department),
          zone: String(data.zone ?? 'General Zone'),
          activeCases: Number(data.activeCases ?? 0),
          resolvedThisMonth: Number(data.resolvedThisMonth ?? 0),
          status: data.status === 'On Field' ? 'On Field' : 'Active',
        };
      });
    } catch (err) {
      console.error(`[NagarSetu] Error fetching '${OFFICERS_COLLECTION}':`, err);
      throw err;
    }
  },

  async updateComplaintStatus(
    docId: string,
    status: ComplaintStatus,
    updatedBy?: string,
    rejectionReason?: string
  ): Promise<void> {
    try {
      const ref = doc(db, ISSUES_COLLECTION, docId);
      const trimmedReason = rejectionReason?.trim();
      await updateDoc(ref, {
        status,
        updatedAt: serverTimestamp(),
        ...(updatedBy ? { updatedBy } : {}),
        rejectionReason: status === 'Rejected' ? trimmedReason || null : null,
      });
      console.info(`[NagarSetu] Updated issues/${docId} status -> '${status}'.`);
    } catch (err) {
      console.error(`[NagarSetu] Failed updating issues/${docId} status:`, err);
      throw err;
    }
  },

  async assignComplaintDepartment(
    docId: string,
    departmentId: DepartmentId,
    updatedBy?: string
  ): Promise<void> {
    try {
      const ref = doc(db, ISSUES_COLLECTION, docId);
      await updateDoc(ref, {
        departmentId,
        departmentName: DEPARTMENTS[departmentId].name,
        updatedAt: serverTimestamp(),
        ...(updatedBy ? { updatedBy } : {}),
      });
      console.info(`[NagarSetu] Assigned issues/${docId} -> '${departmentId}'.`);
    } catch (err) {
      console.error(`[NagarSetu] Failed assigning issues/${docId} department:`, err);
      throw err;
    }
  },
};

export const dataService: DataAdapter = firestoreDataAdapter;
