"use client";

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  query,
  orderBy,
} from "firebase/firestore";
import { db } from "@/src/lib/firebase";
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  ExternalLink,
  MapPin,
  Phone,
  Tag,
  X,
  Loader2,
  Store,
  StickyNote,
  ImagePlus,
} from "lucide-react";
import { useMobileHeader } from "../layout";

/* ─── Types ──────────────────────────────── */
interface Vendor {
  id: string;
  fbPageName: string;
  fbPageLink: string;
  founderFbLink: string;
  founderPhone: string;
  location: string;
  tags: string[];
  notes: string;
  avatarUrl: string;
}

/* ─── Component ──────────────────────────── */
export default function VendorPage() {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const mobileSearchRef = useRef<HTMLInputElement>(null);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentVendorId, setCurrentVendorId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const { setHeaderActions } = useMobileHeader();

  const blankForm: Omit<Vendor, "id"> = {
    fbPageName: "",
    fbPageLink: "",
    founderFbLink: "",
    founderPhone: "",
    location: "",
    tags: [],
    notes: "",
    avatarUrl: "",
  };
  const [formData, setFormData] = useState(blankForm);

  const [tagInput, setTagInput] = useState("");
  const [showTagSuggestions, setShowTagSuggestions] = useState(false);
  const tagInputRef = useRef<HTMLInputElement>(null);

  /* Avatar upload state */
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [isProcessingAvatar, setIsProcessingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  /* ─── Data fetching ────────────────────── */
  const fetchVendors = async () => {
    setIsLoading(true);
    try {
      const q = query(collection(db, "vendors"), orderBy("createdAt", "desc"));
      const snap = await getDocs(q);
      setVendors(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Vendor)));
    } catch (err) {
      console.error("Error fetching vendors:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchVendors();
  }, []);

  /* ─── Mobile header actions ───────────── */
  const openDrawerNew = useCallback(() => openDrawer(), []);
  const toggleMobileSearch = useCallback(() => {
    setIsMobileSearchOpen((prev) => {
      if (!prev) setTimeout(() => mobileSearchRef.current?.focus(), 100);
      return !prev;
    });
  }, []);

  useEffect(() => {
    setHeaderActions(
      <>
        <button
          onClick={toggleMobileSearch}
          className="p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-tertiary transition-colors"
          title="Tìm kiếm"
        >
          <Search className="h-[18px] w-[18px]" />
        </button>
        <button
          onClick={openDrawerNew}
          className="p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-tertiary transition-colors"
          title="Thêm mới"
        >
          <Plus className="h-[18px] w-[18px]" />
        </button>
      </>
    );
    return () => setHeaderActions(null);
  }, [setHeaderActions, openDrawerNew, toggleMobileSearch]);

  /* ─── Derived ──────────────────────────── */
  const allTags = useMemo(() => {
    const s = new Set<string>();
    vendors.forEach((v) => v.tags?.forEach((t) => s.add(t)));
    return Array.from(s);
  }, [vendors]);

  const filtered = useMemo(() => {
    const q = searchTerm.toLowerCase();
    if (!q) return vendors;
    return vendors.filter(
      (v) =>
        v.fbPageName?.toLowerCase().includes(q) ||
        v.location?.toLowerCase().includes(q) ||
        v.tags?.some((t) => t.toLowerCase().includes(q))
    );
  }, [vendors, searchTerm]);

  const tagSuggestions = useMemo(() => {
    return allTags.filter(
      (t) =>
        t.toLowerCase().includes(tagInput.toLowerCase()) &&
        !formData.tags.includes(t)
    );
  }, [allTags, tagInput, formData.tags]);

  /* ─── Handlers ─────────────────────────── */
  const openDrawer = (vendor?: Vendor) => {
    if (vendor) {
      setFormData({
        fbPageName: vendor.fbPageName || "",
        fbPageLink: vendor.fbPageLink || "",
        founderFbLink: vendor.founderFbLink || "",
        founderPhone: vendor.founderPhone || "",
        location: vendor.location || "",
        tags: vendor.tags || [],
        notes: vendor.notes || "",
        avatarUrl: vendor.avatarUrl || "",
      });
      setIsEditing(true);
      setCurrentVendorId(vendor.id);
      setAvatarPreview(vendor.avatarUrl || null);
    } else {
      setFormData(blankForm);
      setIsEditing(false);
      setCurrentVendorId(null);
      setAvatarPreview(null);
    }
    setTagInput("");
    setShowTagSuggestions(false);
    setIsDrawerOpen(true);
  };

  const closeDrawer = () => setIsDrawerOpen(false);

  /* ─── Avatar helpers ────────────────────── */
  const compressImageBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          let width = img.width;
          let height = img.height;
          const MAX_SIZE = 300; // Tăng lên 300 để ảnh sắc nét hơn khi hiển thị to

          if (width > height) {
            if (width > MAX_SIZE) {
              height *= MAX_SIZE / width;
              width = MAX_SIZE;
            }
          } else {
            if (height > MAX_SIZE) {
              width *= MAX_SIZE / height;
              height = MAX_SIZE;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx?.drawImage(img, 0, 0, width, height);

          // Get compressed Base64 string directly
          const dataUrl = canvas.toDataURL("image/webp", 0.8);
          resolve(dataUrl);
        };
        img.onerror = () => reject(new Error("Lỗi khi đọc file ảnh"));
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error("Lỗi khi đọc file"));
      reader.readAsDataURL(file);
    });
  };

  const handleAvatarFile = async (file: File) => {
    if (!file.type.startsWith("image/")) return;
    setIsProcessingAvatar(true);
    try {
      const base64Str = await compressImageBase64(file);
      setAvatarPreview(base64Str);
      // We will save this base64 string directly to Firestore
    } catch (err) {
      console.error(err);
      alert("Không thể xử lý ảnh này.");
    } finally {
      setIsProcessingAvatar(false);
    }
  };

  const removeAvatar = () => {
    setAvatarPreview(null);
    setFormData((p) => ({ ...p, avatarUrl: "" }));
  };

  /* Listen for paste events globally when drawer is open */
  useEffect(() => {
    if (!isDrawerOpen) return;
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          e.preventDefault();
          const file = item.getAsFile();
          if (file) handleAvatarFile(file);
          return;
        }
      }
    };
    document.addEventListener("paste", handlePaste);
    return () => document.removeEventListener("paste", handlePaste);
  }, [isDrawerOpen]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      // Use the preview base64 string as the avatarUrl if a new one was selected
      const avatarUrl = avatarPreview || "";

      const saveData = { ...formData, avatarUrl };

      if (isEditing && currentVendorId) {
        await updateDoc(doc(db, "vendors", currentVendorId), {
          ...saveData,
          updatedAt: serverTimestamp(),
        });
      } else {
        await addDoc(collection(db, "vendors"), {
          ...saveData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await fetchVendors();
      closeDrawer();
    } catch (err: any) {
      console.error("Error saving vendor:", err);
      alert(`Lỗi khi lưu: ${err.message || err}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Bạn có chắc muốn xoá nhà cung cấp này?")) return;
    try {
      await deleteDoc(doc(db, "vendors", id));
      await fetchVendors();
    } catch (err) {
      console.error("Error deleting vendor:", err);
    }
  };

  const addTag = (tag: string) => {
    const t = tag.trim();
    if (t && !formData.tags.includes(t)) {
      setFormData((p) => ({ ...p, tags: [...p.tags, t] }));
    }
    setTagInput("");
    setShowTagSuggestions(false);
    tagInputRef.current?.focus();
  };

  const removeTag = (tag: string) => {
    setFormData((p) => ({ ...p, tags: p.tags.filter((t) => t !== tag) }));
  };

  const set = (key: keyof Omit<Vendor, "id" | "tags">, val: string) =>
    setFormData((p) => ({ ...p, [key]: val }));

  /* ─── Input style constants ────────────── */
  const inputCls =
    "w-full h-10 px-3 rounded-lg border border-border-primary bg-bg-primary text-text-primary text-sm placeholder:text-text-muted focus-ring";
  const labelCls = "block text-[13px] font-medium text-text-secondary mb-1.5";

  /* ─── Render ───────────────────────────── */
  return (
    <div>
      {/* ── Desktop Header (hidden on mobile) ── */}
      <div className="hidden sm:flex sm:items-center justify-between gap-4 mb-6">
        <h1 className="text-lg font-semibold text-text-primary tracking-[-0.01em]">
          Nhà cung cấp
        </h1>
        <button
          onClick={() => openDrawer()}
          className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg bg-text-primary text-bg-primary text-[13px] font-medium hover:opacity-90 active:scale-[0.98] transition-all shrink-0"
        >
          <Plus className="h-4 w-4" />
          Thêm mới
        </button>
      </div>

      {/* ── Mobile Search Bar (expandable) ── */}
      {isMobileSearchOpen && (
        <div className="sm:hidden mb-3 flex items-center gap-2 animate-fade-in">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
            <input
              ref={mobileSearchRef}
              suppressHydrationWarning
              type="text"
              placeholder="Tìm kiếm…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-border-primary bg-bg-secondary text-sm text-text-primary placeholder:text-text-muted focus-ring"
            />
          </div>
          <button
            onClick={() => { setIsMobileSearchOpen(false); setSearchTerm(""); }}
            className="p-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-bg-tertiary transition-colors shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ── Table card ────────────────────── */}
      <div className="bg-bg-primary rounded-xl border border-border-primary shadow-xs">
        {/* Desktop Search */}
        <div className="hidden sm:block px-4 py-3 border-b border-border-primary">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
            <input
              suppressHydrationWarning
              type="text"
              placeholder="Tìm kiếm…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-border-primary bg-bg-secondary text-sm text-text-primary placeholder:text-text-muted focus-ring"
            />
          </div>
        </div>

        {/* ── Mobile cards ────────────────── */}
        <div className="sm:hidden divide-y divide-border-primary">
          {isLoading && vendors.length === 0 ? (
            <div className="py-16 text-center">
              <Loader2 className="h-6 w-6 text-text-muted animate-spin mx-auto mb-3" />
              <p className="text-sm text-text-muted">Đang tải…</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center">
              <Store className="h-10 w-10 text-border-primary mx-auto mb-3" />
              <p className="text-sm font-medium text-text-primary">
                Chưa có nhà cung cấp nào
              </p>
              <p className="text-[13px] text-text-muted mt-1">
                Nhấn &quot;Thêm mới&quot; để bắt đầu.
              </p>
            </div>
          ) : (
            filtered.map((v) => (
              <div key={v.id} className="p-4 relative flex items-center gap-4">
                {/* Avatar */}
                <div className="shrink-0">
                  {v.avatarUrl ? (
                    <img
                      src={v.avatarUrl}
                      alt={v.fbPageName}
                      className="w-[80px] h-[80px] sm:w-[100px] sm:h-[100px] rounded-full object-cover border border-border-primary"
                    />
                  ) : (
                    <div className="w-[80px] h-[80px] sm:w-[100px] sm:h-[100px] rounded-full bg-bg-tertiary border border-border-primary flex items-center justify-center text-text-muted text-2xl font-semibold">
                      {v.fbPageName?.charAt(0)?.toUpperCase() || "?"}
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                {/* Actions */}
                <div className="absolute top-3 right-3 flex gap-1">
                  <button
                    onClick={() => openDrawer(v)}
                    className="p-1.5 rounded-md text-text-muted hover:text-accent hover:bg-accent-light transition-colors"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(v.id)}
                    className="p-1.5 rounded-md text-text-muted hover:text-danger hover:bg-danger-light transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <p className="text-sm font-medium text-text-primary pr-16">
                  {v.fbPageName}
                </p>

                {v.fbPageLink && (
                  <a
                    href={v.fbPageLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[12px] text-accent mt-1"
                  >
                    <ExternalLink className="h-3 w-3" /> Fanpage
                  </a>
                )}

                <div className="mt-3 space-y-1.5 text-[13px] text-text-secondary">
                  {v.founderPhone && (
                    <div className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 text-text-muted shrink-0" />
                      {v.founderPhone}
                    </div>
                  )}
                  {v.location && (
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-text-muted shrink-0" />
                      {v.location}
                    </div>
                  )}
                  {v.founderFbLink && (
                    <a
                      href={v.founderFbLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-accent"
                    >
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      FB Founder
                    </a>
                  )}
                </div>

                {v.tags?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {v.tags.map((t) => (
                      <span
                        key={t}
                        className="inline-block px-2 py-0.5 rounded-md text-[11px] font-medium bg-accent-light text-accent border border-accent-border"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* ── Desktop table ───────────────── */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border-primary text-[12px] font-medium text-text-muted uppercase tracking-wider">
                <th className="text-left px-4 py-2.5 w-12"></th>
                <th className="text-left px-4 py-2.5">Tên Fanpage</th>
                <th className="text-left px-4 py-2.5">Liên hệ</th>
                <th className="text-left px-4 py-2.5">Khu vực</th>
                <th className="text-left px-4 py-2.5">Tags</th>
                <th className="text-right px-4 py-2.5 w-20" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border-secondary">
              {isLoading && vendors.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <Loader2 className="h-6 w-6 text-text-muted animate-spin mx-auto mb-3" />
                    <p className="text-sm text-text-muted">Đang tải…</p>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <Store className="h-10 w-10 text-border-primary mx-auto mb-3" />
                    <p className="text-sm font-medium text-text-primary">
                      Chưa có nhà cung cấp nào
                    </p>
                    <p className="text-[13px] text-text-muted mt-1">
                      Nhấn &quot;Thêm mới&quot; để bắt đầu.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((v) => (
                  <tr
                    key={v.id}
                    className="group hover:bg-bg-secondary/60 transition-colors"
                  >
                    <td className="px-4 py-3">
                      {v.avatarUrl ? (
                        <img
                          src={v.avatarUrl}
                          alt={v.fbPageName}
                          className="w-12 h-12 rounded-full object-cover border border-border-primary"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-bg-tertiary border border-border-primary flex items-center justify-center text-text-muted text-sm font-semibold">
                          {v.fbPageName?.charAt(0)?.toUpperCase() || "?"}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium text-text-primary">
                        {v.fbPageName}
                      </p>
                      {v.fbPageLink && (
                        <a
                          href={v.fbPageLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[12px] text-accent hover:underline mt-0.5"
                        >
                          <ExternalLink className="h-3 w-3" /> Xem trang
                        </a>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-text-secondary">
                      {v.founderPhone && (
                        <div className="flex items-center gap-1.5 text-[13px]">
                          <Phone className="h-3.5 w-3.5 text-text-muted" />
                          {v.founderPhone}
                        </div>
                      )}
                      {v.founderFbLink && (
                        <a
                          href={v.founderFbLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[12px] text-accent hover:underline mt-0.5"
                        >
                          <ExternalLink className="h-3 w-3" /> FB Founder
                        </a>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {v.location ? (
                        <span className="text-sm text-text-secondary">
                          {v.location}
                        </span>
                      ) : (
                        <span className="text-[13px] text-text-muted">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {v.tags?.map((t) => (
                          <span
                            key={t}
                            className="inline-block px-2 py-0.5 rounded-md text-[11px] font-medium bg-accent-light text-accent border border-accent-border"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => openDrawer(v)}
                          className="p-1.5 rounded-md text-text-muted hover:text-accent hover:bg-accent-light transition-colors"
                          title="Sửa"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(v.id)}
                          className="p-1.5 rounded-md text-text-muted hover:text-danger hover:bg-danger-light transition-colors"
                          title="Xoá"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Drawer ────────────────────────── */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-[100]">
          <div
            className="fixed inset-0 bg-black/30 animate-fade-in"
            onClick={closeDrawer}
          />

          <div className="fixed inset-y-0 right-0 w-full max-w-md bg-bg-primary border-l border-border-primary shadow-2xl flex flex-col animate-slide-in-right">
            {/* Drawer header */}
            <div className="h-14 flex items-center justify-between px-5 border-b border-border-primary shrink-0">
              <h2 className="text-[15px] font-semibold text-text-primary">
                {isEditing ? "Sửa nhà cung cấp" : "Thêm nhà cung cấp"}
              </h2>
              <button
                onClick={closeDrawer}
                className="p-1.5 rounded-md text-text-muted hover:text-text-primary hover:bg-bg-tertiary transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Drawer body */}
            <div className="flex-1 overflow-y-auto p-5 pb-28">
              <form id="vendor-form" onSubmit={handleSave} className="space-y-5">
                {/* Avatar upload */}
                <div>
                  <label className={labelCls}>Avatar</label>
                  <div
                    className="relative flex items-center gap-4 p-3 rounded-lg border border-dashed border-border-primary bg-bg-secondary hover:bg-bg-tertiary transition-colors cursor-pointer"
                    onClick={() => avatarInputRef.current?.click()}
                  >
                    {avatarPreview ? (
                      <div className="relative">
                        <img
                          src={avatarPreview}
                          alt="Avatar preview"
                          className="w-14 h-14 rounded-full object-cover border-2 border-border-primary"
                        />
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); removeAvatar(); }}
                          className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-danger text-white flex items-center justify-center hover:bg-danger/80 transition-colors"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <div className="w-14 h-14 rounded-full bg-bg-primary border-2 border-dashed border-border-primary flex items-center justify-center text-text-muted">
                        <ImagePlus className="h-5 w-5" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-medium text-text-secondary">
                        {avatarPreview ? "Thay đổi ảnh" : "Thêm avatar"}
                      </p>
                      <p className="text-[11px] text-text-muted mt-0.5">
                        Nhấn để chọn file, hoặc copy ảnh rồi Ctrl+V
                      </p>
                    </div>
                    {isProcessingAvatar && (
                      <Loader2 className="h-4 w-4 animate-spin text-accent shrink-0" />
                    )}
                  </div>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleAvatarFile(file);
                      e.target.value = "";
                    }}
                  />
                </div>

                <div>
                  <label className={labelCls}>
                    Tên Fanpage <span className="text-danger">*</span>
                  </label>
                  <input
                    suppressHydrationWarning
                    type="text"
                    required
                    value={formData.fbPageName}
                    onChange={(e) => set("fbPageName", e.target.value)}
                    className={inputCls}
                    placeholder="VD: Gỗ Mỹ Nghệ ABC"
                  />
                </div>

                <div>
                  <label className={labelCls}>Link Fanpage</label>
                  <input
                    suppressHydrationWarning
                    type="url"
                    value={formData.fbPageLink}
                    onChange={(e) => set("fbPageLink", e.target.value)}
                    className={inputCls}
                    placeholder="https://facebook.com/..."
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls}>SĐT Founder</label>
                    <input
                      suppressHydrationWarning
                      type="tel"
                      value={formData.founderPhone}
                      onChange={(e) => set("founderPhone", e.target.value)}
                      className={inputCls}
                      placeholder="0901 234 567"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Khu vực</label>
                    <input
                      suppressHydrationWarning
                      type="text"
                      value={formData.location}
                      onChange={(e) => set("location", e.target.value)}
                      className={inputCls}
                      placeholder="HCM, Hà Nội…"
                    />
                  </div>
                </div>

                <div>
                  <label className={labelCls}>FB cá nhân Founder</label>
                  <input
                    suppressHydrationWarning
                    type="url"
                    value={formData.founderFbLink}
                    onChange={(e) => set("founderFbLink", e.target.value)}
                    className={inputCls}
                    placeholder="https://facebook.com/..."
                  />
                </div>

                {/* Tags */}
                <div className="relative">
                  <label className={labelCls}>Tags</label>
                  <div className="min-h-[40px] p-1.5 rounded-lg border border-border-primary bg-bg-primary flex flex-wrap gap-1.5 focus-within:shadow-[0_0_0_2px_var(--color-bg-primary),0_0_0_4px_var(--color-accent)] focus-within:border-accent transition-all">
                    {formData.tags.map((t) => (
                      <span
                        key={t}
                        className="inline-flex items-center gap-1 h-7 px-2 rounded-md text-[12px] font-medium bg-accent-light text-accent border border-accent-border"
                      >
                        {t}
                        <button
                          type="button"
                          onClick={() => removeTag(t)}
                          className="hover:text-accent/70 p-0.5"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                    <input
                      ref={tagInputRef}
                      suppressHydrationWarning
                      type="text"
                      value={tagInput}
                      onChange={(e) => {
                        setTagInput(e.target.value);
                        setShowTagSuggestions(true);
                      }}
                      onFocus={() => setShowTagSuggestions(true)}
                      onBlur={() =>
                        setTimeout(() => setShowTagSuggestions(false), 200)
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addTag(tagInput);
                        } else if (
                          e.key === "Backspace" &&
                          !tagInput &&
                          formData.tags.length
                        ) {
                          removeTag(formData.tags[formData.tags.length - 1]);
                        }
                      }}
                      className="flex-1 min-w-[100px] h-7 bg-transparent border-none text-sm text-text-primary placeholder:text-text-muted focus:outline-none px-1"
                      placeholder={formData.tags.length === 0 ? "Nhập tag…" : ""}
                    />
                  </div>

                  {showTagSuggestions &&
                    (tagInput || tagSuggestions.length > 0) && (
                      <div className="absolute z-10 w-full mt-1.5 bg-bg-primary border border-border-primary rounded-lg shadow-lg max-h-40 overflow-y-auto animate-fade-in">
                        {tagInput &&
                          !tagSuggestions.includes(tagInput.trim()) &&
                          !formData.tags.includes(tagInput.trim()) && (
                            <button
                              type="button"
                              onClick={() => addTag(tagInput)}
                              className="w-full text-left px-3 py-2 text-[13px] text-text-secondary hover:bg-bg-secondary flex items-center gap-2 transition-colors"
                            >
                              <Plus className="h-3.5 w-3.5 text-accent" />
                              Tạo &quot;{tagInput}&quot;
                            </button>
                          )}
                        {tagSuggestions.map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => addTag(t)}
                            className="w-full text-left px-3 py-2 text-[13px] text-text-secondary hover:bg-bg-secondary flex items-center gap-2 transition-colors"
                          >
                            <Tag className="h-3.5 w-3.5 text-text-muted" />
                            {t}
                          </button>
                        ))}
                      </div>
                    )}
                </div>

                <div>
                  <label className={labelCls}>Ghi chú</label>
                  <textarea
                    suppressHydrationWarning
                    value={formData.notes}
                    onChange={(e) => set("notes", e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2.5 rounded-lg border border-border-primary bg-bg-primary text-text-primary text-sm placeholder:text-text-muted focus-ring resize-none"
                    placeholder="Ghi chú thêm…"
                  />
                </div>
              </form>
            </div>

            {/* Drawer footer */}
            <div className="absolute bottom-0 left-0 right-0 h-16 flex items-center justify-end gap-2 px-5 border-t border-border-primary bg-bg-primary">
              <button
                type="button"
                onClick={closeDrawer}
                className="h-9 px-4 rounded-lg border border-border-primary text-[13px] font-medium text-text-secondary hover:bg-bg-secondary transition-colors"
              >
                Hủy
              </button>
              <button
                type="submit"
                form="vendor-form"
                disabled={isSaving}
                className="h-9 px-4 rounded-lg bg-text-primary text-bg-primary text-[13px] font-medium hover:opacity-90 active:scale-[0.98] transition-all inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {isEditing ? "Lưu" : "Thêm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
