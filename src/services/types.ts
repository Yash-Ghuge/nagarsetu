import type { DepartmentId } from '../auth/types';

export type ComplaintStatus =
  | 'Pending'
  | 'In Progress'
  | 'Resolved'
  | 'Rejected';

export type ComplaintSeverity = 'Critical' | 'High' | 'Medium' | 'Low';

export interface MediaItem {
  url: string;
  type: 'image' | 'video';
}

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
  mediaItems: MediaItem[];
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

export type CityUpdatePriority = 'Normal' | 'Important' | 'Urgent';

export interface CityUpdate {
  id: string;
  title: string;
  message: string;
  department: string;
  departmentId: DepartmentId;
  area: string;
  priority: CityUpdatePriority;
  createdBy: string;
  createdByName: string;
  active: boolean;
  imageUrl: string;
  imageBase64: string;
  /** Resolved image src for UI rendering (imageUrl or data URI from imageBase64) */
  previewImageSrc: string | null;
  createdAt: string;
  createdAtMs: number;
}

export interface CreateCityUpdateInput {
  title: string;
  message: string;
  department: string;
  departmentId: DepartmentId;
  area?: string;
  priority: CityUpdatePriority;
  createdBy: string;
  createdByName: string;
  imageUrl?: string;
  imageBase64?: string;
}

export interface UpdateCityUpdateInput {
  title: string;
  message: string;
  department: string;
  departmentId: DepartmentId;
  area?: string;
  priority: CityUpdatePriority;
  imageUrl?: string;
  imageBase64?: string;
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
  subscribeToCityUpdates(
    onData: (updates: CityUpdate[]) => void,
    onError: (error: Error) => void
  ): () => void;
  createCityUpdate(input: CreateCityUpdateInput): Promise<string>;
  updateCityUpdate(id: string, input: UpdateCityUpdateInput): Promise<void>;
  toggleCityUpdateActive(id: string, active: boolean): Promise<void>;
  deleteCityUpdate(id: string): Promise<void>;
}
