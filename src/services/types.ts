import type { DepartmentId } from '../auth/types';

export type ComplaintStatus =
  | 'Pending'
  | 'In Progress'
  | 'Resolved'
  | 'Rejected';

export type ComplaintSeverity = 'Critical' | 'High' | 'Medium' | 'Low';

export interface Complaint {
  /** Firestore document ID (issues/{docId}) used for updates */
  docId: string;
  /** Android-generated complaintId field (falls back to docId) */
  id: string;
  title: string;
  category: string;
  description: string;
  mediaUrl: string | null;
  mediaType: 'image' | 'video' | null;
  departmentId: DepartmentId;
  departmentLabel: string;
  hasExplicitDepartment: boolean;
  location: string;
  gps: string;
  latitude: number | null;
  longitude: number | null;
  userId: string;
  userEmail: string;
  reporterPhone: string | null;
  reportedBy: string;
  submittedAt: string;
  submittedAtMs: number;
  updatedAt: string | null;
  updatedBy: string | null;
  rejectionReason: string | null;
  status: ComplaintStatus;
  severity: ComplaintSeverity;
}

export interface MunicipalOfficer {
  id: string;
  name: string;
  badgeId: string;
  email: string;
  departmentId: DepartmentId;
  zone: string;
  activeCases: number;
  resolvedThisMonth: number;
  status: 'Active' | 'On Field';
}

export interface CitizenProfile {
  uid: string;
  name: string | null;
  username: string | null;
  email: string | null;
  phoneNumber: string | null;
}

export interface DataAdapter {
  fetchComplaints(departmentId?: DepartmentId | null): Promise<Complaint[]>;
  subscribeToComplaints(
    departmentId: DepartmentId | null,
    onData: (complaints: Complaint[]) => void,
    onError: (error: Error) => void
  ): () => void;
  subscribeToIssue(
    docId: string,
    onData: (complaint: Complaint | null) => void,
    onError: (error: Error) => void
  ): () => void;
  fetchCitizenProfile(userId: string): Promise<CitizenProfile | null>;
  fetchOfficers(): Promise<MunicipalOfficer[]>;
  updateComplaintStatus(
    docId: string,
    status: ComplaintStatus,
    updatedBy?: string,
    rejectionReason?: string
  ): Promise<void>;
  assignComplaintDepartment(
    docId: string,
    departmentId: DepartmentId,
    updatedBy?: string
  ): Promise<void>;
}
