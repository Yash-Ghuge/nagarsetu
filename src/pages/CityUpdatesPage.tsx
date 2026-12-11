import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  Archive,
  ArchiveRestore,
  Calendar,
  CheckCircle2,
  ImagePlus,
  MapPin,
  Maximize2,
  Megaphone,
  Pencil,
  Search,
  Send,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { ALL_DEPARTMENT_IDS, DEPARTMENTS } from '../auth/departments';
import type { DepartmentId } from '../auth/types';
import { auth } from '../firebase';
import { dataService } from '../services/dataService';
import type { CityUpdate, CityUpdatePriority } from '../services/types';
import { uploadCityUpdatePhoto, validateImageFile } from '../utils/cityUpdateMedia';

const PRIORITIES: CityUpdatePriority[] = ['Normal', 'Important', 'Urgent'];

const PRIORITY_BADGE: Record<CityUpdatePriority, string> = {
  Normal: 'bg-slate-100 text-slate-700 border-slate-200',
  Important: 'bg-amber-50 text-amber-700 border-amber-200',
  Urgent: 'bg-rose-50 text-rose-700 border-rose-200',
};

interface PhotoPickerProps {
  id: string;
  previewSrc: string | null;
  disabled?: boolean;
  onSelectFile: (file: File) => void;
  onRemove: () => void;
}

function PhotoPicker({
  id,
  previewSrc,
  disabled = false,
  onSelectFile,
  onRemove,
}: PhotoPickerProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      onSelectFile(file);
    }
    e.target.value = '';
  }

  return (
    <div>
      <span className="block text-xs font-semibold text-slate-700 mb-1.5">
        Photo Attachment <span className="font-normal text-slate-400">(optional)</span>
      </span>

      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="image/*"
        disabled={disabled}
        onChange={handleFileChange}
        className="sr-only"
      />

      {previewSrc ? (
        <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
          <img
            src={previewSrc}
            alt="City update attachment preview"
            className="h-40 w-full object-cover"
          />
          <div className="absolute top-2 right-2 flex items-center gap-1.5">
            <button
              type="button"
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
              className="rounded-lg bg-white/90 backdrop-blur-xs border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-white shadow-xs cursor-pointer disabled:opacity-50"
            >
              Replace
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={onRemove}
              className="inline-flex items-center gap-1 rounded-lg bg-rose-600/95 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-rose-700 shadow-xs cursor-pointer disabled:opacity-50"
            >
              <X className="h-3 w-3" />
              Remove photo
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="w-full rounded-xl border border-dashed border-slate-300 bg-slate-50/60 py-5 px-4 flex flex-col items-center justify-center gap-1.5 text-slate-500 hover:border-indigo-300 hover:bg-indigo-50/30 hover:text-indigo-700 transition-colors cursor-pointer disabled:opacity-50"
        >
          <ImagePlus className="h-5 w-5" />
          <span className="text-xs font-medium">Click to upload photo</span>
          <span className="text-[11px] text-slate-400">
            Auto-compressed (max 1200px JPEG)
          </span>
        </button>
      )}
    </div>
  );
}

export function CityUpdatesPage() {
  const { user, can } = useAuth();
  const canChooseAnyDepartment = can('departments:view_all');
  const defaultDeptId: DepartmentId = user?.departmentId ?? 'road';

  const [updates, setUpdates] = useState<CityUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Publish Form State
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [area, setArea] = useState('');
  const [priority, setPriority] = useState<CityUpdatePriority>('Normal');
  const [departmentId, setDepartmentId] = useState<DepartmentId>(defaultDeptId);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedPreview, setSelectedPreview] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [publishStage, setPublishStage] = useState<string>('');

  // Feed Filter State
  const [statusTab, setStatusTab] = useState<'ALL' | 'ACTIVE' | 'ARCHIVED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<CityUpdate | null>(null);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  // Edit Modal State
  const [editingItem, setEditingItem] = useState<CityUpdate | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editMessage, setEditMessage] = useState('');
  const [editArea, setEditArea] = useState('');
  const [editPriority, setEditPriority] = useState<CityUpdatePriority>('Normal');
  const [editDepartmentId, setEditDepartmentId] = useState<DepartmentId>('road');
  const [editFile, setEditFile] = useState<File | null>(null);
  const [editPreview, setEditPreview] = useState<string | null>(null);
  const [editPhotoRemoved, setEditPhotoRemoved] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    setDepartmentId(user?.departmentId ?? 'road');
  }, [user?.departmentId]);

  useEffect(() => {
    return () => {
      if (selectedPreview) URL.revokeObjectURL(selectedPreview);
    };
  }, [selectedPreview]);

  useEffect(() => {
    return () => {
      if (editPreview && editPreview.startsWith('blob:')) {
        URL.revokeObjectURL(editPreview);
      }
    };
  }, [editPreview]);

  useEffect(() => {
    setLoading(true);
    setErrorMsg(null);

    const unsubscribe = dataService.subscribeToCityUpdates(
      (records) => {
        setUpdates(records);
        setLoading(false);
      },
      (err) => {
        setErrorMsg(err.message || 'Failed to load city updates from Firestore.');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const counts = useMemo(() => {
    const active = updates.filter((u) => u.active).length;
    const archived = updates.filter((u) => !u.active).length;
    return { all: updates.length, active, archived };
  }, [updates]);

  const filteredUpdates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return updates.filter((u) => {
      if (statusTab === 'ACTIVE' && !u.active) return false;
      if (statusTab === 'ARCHIVED' && u.active) return false;
      if (!q) return true;
      return (
        u.title.toLowerCase().includes(q) ||
        u.message.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q) ||
        u.area.toLowerCase().includes(q)
      );
    });
  }, [updates, statusTab, searchQuery]);

  function handleSelectPublishPhoto(file: File) {
    const err = validateImageFile(file);
    if (err) {
      setErrorMsg(err);
      return;
    }
    setErrorMsg(null);
    if (selectedPreview) URL.revokeObjectURL(selectedPreview);
    setSelectedFile(file);
    setSelectedPreview(URL.createObjectURL(file));
  }

  function handleRemovePublishPhoto() {
    if (selectedPreview) URL.revokeObjectURL(selectedPreview);
    setSelectedFile(null);
    setSelectedPreview(null);
  }

  async function handlePublish(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmedTitle = title.trim();
    const trimmedMessage = message.trim();
    const trimmedArea = area.trim();

    if (!trimmedTitle || trimmedTitle.length > 140) {
      setErrorMsg('Title is required and must be between 1 and 140 characters.');
      return;
    }
    if (!trimmedMessage || trimmedMessage.length > 2000) {
      setErrorMsg('Message is required and must be between 1 and 2000 characters.');
      return;
    }
    if (trimmedArea.length > 140) {
      setErrorMsg('Area must be 140 characters or fewer.');
      return;
    }

    const uid = auth.currentUser?.uid;
    if (!uid) {
      setErrorMsg(
        'Firebase Auth session is not active. Please logout and sign in again to publish.'
      );
      return;
    }

    const effectiveDeptId = canChooseAnyDepartment ? departmentId : defaultDeptId;
    const effectiveDeptName = DEPARTMENTS[effectiveDeptId].name;

    setPublishing(true);
    try {
      let imageUrl = '';
      let imageBase64 = '';

      if (selectedFile) {
        setPublishStage('Uploading photo...');
        const uploaded = await uploadCityUpdatePhoto(selectedFile);
        imageUrl = uploaded.imageUrl;
        imageBase64 = uploaded.imageBase64;
      }

      setPublishStage('Publishing...');
      await dataService.createCityUpdate({
        title: trimmedTitle,
        message: trimmedMessage,
        department: effectiveDeptName,
        departmentId: effectiveDeptId,
        area: trimmedArea,
        priority,
        createdBy: uid,
        createdByName: user?.name || user?.email || 'Municipal Authority',
        imageUrl,
        imageBase64,
      });

      setTitle('');
      setMessage('');
      setArea('');
      setPriority('Normal');
      handleRemovePublishPhoto();
      setSuccessMsg('City update published live to the Citizen Android app.');
      setTimeout(() => setSuccessMsg(null), 3500);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to publish city update.'
      );
    } finally {
      setPublishing(false);
      setPublishStage('');
    }
  }

  async function handleToggleActive(item: CityUpdate) {
    setBusyId(item.id);
    setErrorMsg(null);
    try {
      await dataService.toggleCityUpdateActive(item.id, !item.active);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to update announcement status.'
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteConfirmed() {
    if (!confirmDeleteItem) return;
    setBusyId(confirmDeleteItem.id);
    setErrorMsg(null);
    try {
      await dataService.deleteCityUpdate(confirmDeleteItem.id);
      setConfirmDeleteItem(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to delete announcement.'
      );
    } finally {
      setBusyId(null);
    }
  }

  function canManageItem(item: CityUpdate): boolean {
    if (canChooseAnyDepartment) return true;
    return user?.departmentId === item.departmentId;
  }

  function openEditModal(item: CityUpdate) {
    setEditingItem(item);
    setEditTitle(item.title);
    setEditMessage(item.message);
    setEditArea(item.area);
    setEditPriority(item.priority);
    setEditDepartmentId(item.departmentId);
    setEditFile(null);
    setEditPreview(item.previewImageSrc);
    setEditPhotoRemoved(false);
    setErrorMsg(null);
  }

  function handleSelectEditPhoto(file: File) {
    const err = validateImageFile(file);
    if (err) {
      setErrorMsg(err);
      return;
    }
    setErrorMsg(null);
    if (editPreview && editPreview.startsWith('blob:')) {
      URL.revokeObjectURL(editPreview);
    }
    setEditFile(file);
    setEditPreview(URL.createObjectURL(file));
    setEditPhotoRemoved(false);
  }

  function handleRemoveEditPhoto() {
    if (editPreview && editPreview.startsWith('blob:')) {
      URL.revokeObjectURL(editPreview);
    }
    setEditFile(null);
    setEditPreview(null);
    setEditPhotoRemoved(true);
  }

  async function handleSaveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editingItem) return;

    const trimmedTitle = editTitle.trim();
    const trimmedMessage = editMessage.trim();
    const trimmedArea = editArea.trim();

    if (!trimmedTitle || trimmedTitle.length > 140) {
      setErrorMsg('Title is required and must be between 1 and 140 characters.');
      return;
    }
    if (!trimmedMessage || trimmedMessage.length > 2000) {
      setErrorMsg('Message is required and must be between 1 and 2000 characters.');
      return;
    }

    const effectiveDeptId = canChooseAnyDepartment
      ? editDepartmentId
      : editingItem.departmentId;

    setSavingEdit(true);
    setErrorMsg(null);
    try {
      let imageUrl = editingItem.imageUrl;
      let imageBase64 = editingItem.imageBase64;

      if (editFile) {
        const uploaded = await uploadCityUpdatePhoto(editFile);
        imageUrl = uploaded.imageUrl;
        imageBase64 = uploaded.imageBase64;
      } else if (editPhotoRemoved) {
        imageUrl = '';
        imageBase64 = '';
      }

      await dataService.updateCityUpdate(editingItem.id, {
        title: trimmedTitle,
        message: trimmedMessage,
        department: DEPARTMENTS[effectiveDeptId].name,
        departmentId: effectiveDeptId,
        area: trimmedArea,
        priority: editPriority,
        imageUrl,
        imageBase64,
      });

      setEditingItem(null);
      setSuccessMsg('City update details saved.');
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to update announcement details.'
      );
    } finally {
      setSavingEdit(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">City Updates</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Publish and manage real-time municipal announcements for the Nagar Setu Citizen app.
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Publish City Update Form (5 cols) */}
        <form
          onSubmit={handlePublish}
          className="lg:col-span-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.05)] space-y-4"
        >
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Megaphone className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Post City Update</h2>
              <p className="text-[11px] text-slate-500">Broadcasts immediately to citizens</p>
            </div>
          </div>

          {/* Title */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <label htmlFor="cu-title" className="font-semibold text-slate-700">
                Title <span className="text-rose-500">*</span>
              </label>
              <span className="text-[11px] text-slate-400">{title.length}/140</span>
            </div>
            <input
              id="cu-title"
              type="text"
              maxLength={140}
              required
              disabled={publishing}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Scheduled water supply maintenance"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/15 disabled:opacity-60"
            />
          </div>

          {/* Department */}
          <div>
            <label htmlFor="cu-dept" className="block text-xs font-semibold text-slate-700 mb-1">
              Department
            </label>
            {canChooseAnyDepartment ? (
              <select
                id="cu-dept"
                disabled={publishing}
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value as DepartmentId)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-400 focus:outline-none cursor-pointer disabled:opacity-60"
              >
                {ALL_DEPARTMENT_IDS.map((dId) => (
                  <option key={dId} value={dId}>
                    {DEPARTMENTS[dId].name}
                  </option>
                ))}
              </select>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700">
                {DEPARTMENTS[defaultDeptId].name}
              </div>
            )}
          </div>

          {/* Area */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <label htmlFor="cu-area" className="font-semibold text-slate-700">
                Area / Ward / Road
              </label>
              <span className="text-[11px] text-slate-400">{area.length}/140</span>
            </div>
            <input
              id="cu-area"
              type="text"
              maxLength={140}
              disabled={publishing}
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="e.g. Ward 12, Parvati Nagar, Amravati"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/15 disabled:opacity-60"
            />
          </div>

          {/* Priority */}
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">Priority</span>
            <div className="grid grid-cols-3 gap-2">
              {PRIORITIES.map((p) => {
                const active = priority === p;
                return (
                  <button
                    key={p}
                    type="button"
                    disabled={publishing}
                    onClick={() => setPriority(p)}
                    className={`rounded-xl border py-2 text-xs font-semibold transition-all cursor-pointer disabled:opacity-60 ${
                      active
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700 ring-1 ring-indigo-500/20'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Message */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <label htmlFor="cu-message" className="font-semibold text-slate-700">
                Announcement Message <span className="text-rose-500">*</span>
              </label>
              <span className="text-[11px] text-slate-400">{message.length}/2000</span>
            </div>
            <textarea
              id="cu-message"
              rows={4}
              maxLength={2000}
              required
              disabled={publishing}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Provide clear details, affected timings, or alternate routes for citizens..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/15 disabled:opacity-60"
            />
          </div>

          {/* Optional Photo Picker */}
          <PhotoPicker
            id="cu-photo"
            previewSrc={selectedPreview}
            disabled={publishing}
            onSelectFile={handleSelectPublishPhoto}
            onRemove={handleRemovePublishPhoto}
          />

          <button
            type="submit"
            disabled={publishing}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 px-4 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 active:scale-[0.99] disabled:opacity-60 transition-all cursor-pointer"
          >
            <Send className="h-4 w-4" />
            <span>{publishing ? publishStage || 'Publishing...' : 'Publish City Update'}</span>
          </button>
        </form>

        {/* Right: Real-Time Published Updates Feed (7 cols) */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_10px_-3px_rgba(15,23,42,0.05)] overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              {[
                { key: 'ALL' as const, label: 'All', count: counts.all },
                { key: 'ACTIVE' as const, label: 'Active', count: counts.active },
                { key: 'ARCHIVED' as const, label: 'Archived', count: counts.archived },
              ].map((tab) => {
                const active = statusTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusTab(tab.key)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-slate-100/80 text-slate-600 hover:bg-slate-200/70'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`rounded-full px-1.5 text-[10px] tabular-nums ${
                        active ? 'bg-white/20 text-white' : 'bg-white text-slate-600'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search updates..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-400 focus:outline-none"
              />
            </div>
          </div>

          {loading ? (
            <div className="p-6 space-y-4 animate-pulse">
              {[1, 2].map((n) => (
                <div key={n} className="space-y-2">
                  <div className="h-4 w-48 rounded bg-slate-200" />
                  <div className="h-3 w-full rounded bg-slate-100" />
                </div>
              ))}
            </div>
          ) : filteredUpdates.length === 0 ? (
            <div className="py-16 px-4 text-center">
              <Megaphone className="mx-auto h-7 w-7 text-slate-300" />
              <p className="mt-3 text-sm font-semibold text-slate-800">No city updates found</p>
              <p className="mt-1 text-xs text-slate-500">
                Publish an announcement on the left to notify citizens in real time.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredUpdates.map((item) => {
                const deptMeta = DEPARTMENTS[item.departmentId];
                const isBusy = busyId === item.id;
                const editable = canManageItem(item);

                return (
                  <div
                    key={item.id}
                    className={`p-5 space-y-3 transition-colors ${
                      item.active ? 'bg-white' : 'bg-slate-50/70 opacity-80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${deptMeta.badgeClass}`}
                          >
                            {item.department}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${PRIORITY_BADGE[item.priority]}`}
                          >
                            {item.priority}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                              item.active
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-200/80 text-slate-600'
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                item.active ? 'bg-emerald-500' : 'bg-slate-400'
                              }`}
                            />
                            {item.active ? 'Active' : 'Archived'}
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                      </div>

                      {editable && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => openEditModal(item)}
                            title="Edit details"
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                          >
                            <Pencil className="h-3 w-3" />
                            Edit
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleActive(item)}
                            title={item.active ? 'Archive update' : 'Republish update'}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                          >
                            {item.active ? (
                              <>
                                <Archive className="h-3 w-3" />
                                Archive
                              </>
                            ) : (
                              <>
                                <ArchiveRestore className="h-3 w-3" />
                                Activate
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteItem(item)}
                            title="Delete update"
                            aria-label="Delete update"
                            className="rounded-lg border border-rose-200 bg-rose-50/70 p-1.5 text-rose-600 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    <p className="text-xs leading-relaxed text-slate-600 whitespace-pre-line">
                      {item.message}
                    </p>

                    {item.previewImageSrc && (
                      <div className="relative overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100 max-w-md group">
                        <img
                          src={item.previewImageSrc}
                          alt={item.title}
                          onClick={() => setLightboxSrc(item.previewImageSrc)}
                          className="max-h-52 w-full object-cover cursor-zoom-in group-hover:opacity-95 transition-opacity"
                        />
                        <button
                          type="button"
                          onClick={() => setLightboxSrc(item.previewImageSrc)}
                          aria-label="Preview full image"
                          className="absolute bottom-2 right-2 rounded-lg bg-slate-900/70 p-1.5 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        >
                          <Maximize2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}

                    <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400">
                      {item.area && (
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <MapPin className="h-3 w-3" />
                          {item.area}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <User className="h-3 w-3" />
                        {item.createdByName}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {item.createdAt}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Edit City Update Modal */}
      {editingItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-[2px] p-4 overflow-y-auto"
          onClick={() => !savingEdit && setEditingItem(null)}
        >
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4 animate-[fadeIn_150ms_ease-out] my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-semibold text-slate-900">Edit City Update</h3>
              <button
                type="button"
                disabled={savingEdit}
                onClick={() => setEditingItem(null)}
                aria-label="Close edit modal"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <label htmlFor="edit-cu-title" className="font-semibold text-slate-700">
                  Title <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] text-slate-400">{editTitle.length}/140</span>
              </div>
              <input
                id="edit-cu-title"
                type="text"
                maxLength={140}
                required
                disabled={savingEdit}
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/15 disabled:opacity-60"
              />
            </div>

            {canChooseAnyDepartment && (
              <div>
                <label
                  htmlFor="edit-cu-dept"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Department
                </label>
                <select
                  id="edit-cu-dept"
                  disabled={savingEdit}
                  value={editDepartmentId}
                  onChange={(e) => setEditDepartmentId(e.target.value as DepartmentId)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-400 focus:outline-none cursor-pointer disabled:opacity-60"
                >
                  {ALL_DEPARTMENT_IDS.map((dId) => (
                    <option key={dId} value={dId}>
                      {DEPARTMENTS[dId].name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <label htmlFor="edit-cu-area" className="font-semibold text-slate-700">
                  Area / Ward / Road
                </label>
                <span className="text-[11px] text-slate-400">{editArea.length}/140</span>
              </div>
              <input
                id="edit-cu-area"
                type="text"
                maxLength={140}
                disabled={savingEdit}
                value={editArea}
                onChange={(e) => setEditArea(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/15 disabled:opacity-60"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-1.5">Priority</span>
              <div className="grid grid-cols-3 gap-2">
                {PRIORITIES.map((p) => {
                  const active = editPriority === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      disabled={savingEdit}
                      onClick={() => setEditPriority(p)}
                      className={`rounded-xl border py-2 text-xs font-semibold transition-all cursor-pointer disabled:opacity-60 ${
                        active
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700 ring-1 ring-indigo-500/20'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <label htmlFor="edit-cu-message" className="font-semibold text-slate-700">
                  Announcement Message <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] text-slate-400">{editMessage.length}/2000</span>
              </div>
              <textarea
                id="edit-cu-message"
                rows={4}
                maxLength={2000}
                required
                disabled={savingEdit}
                value={editMessage}
                onChange={(e) => setEditMessage(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/15 disabled:opacity-60"
              />
            </div>

            <PhotoPicker
              id="edit-cu-photo"
              previewSrc={editPreview}
              disabled={savingEdit}
              onSelectFile={handleSelectEditPhoto}
              onRemove={handleRemoveEditPhoto}
            />

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={savingEdit}
                onClick={() => setEditingItem(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer disabled:opacity-60"
              >
                {savingEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-[2px] p-4"
          onClick={() => setConfirmDeleteItem(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4 animate-[fadeIn_150ms_ease-out]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900">Delete City Update?</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  &ldquo;{confirmDeleteItem.title}&rdquo; will be permanently removed from
                  Firestore and the Citizen app.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={Boolean(busyId)}
                onClick={() => setConfirmDeleteItem(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(busyId)}
                onClick={handleDeleteConfirmed}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer disabled:opacity-50"
              >
                {busyId ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Image Lightbox */}
      {lightboxSrc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4"
          onClick={() => setLightboxSrc(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxSrc(null)}
            aria-label="Close image preview"
            className="absolute top-4 right-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxSrc}
            alt="City update attachment"
            className="max-h-[90vh] max-w-[92vw] rounded-xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
