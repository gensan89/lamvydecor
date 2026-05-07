"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { 
  collection, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  serverTimestamp,
  query,
  orderBy
} from "firebase/firestore";
import { db } from "@/src/lib/firebase";
import { 
  Plus, 
  Search, 
  MoreVertical, 
  Edit2, 
  Trash2, 
  ExternalLink,
  MapPin,
  Phone,
  Tag,
  X,
  Loader2,
  FileText,
  Store
} from "lucide-react";

interface Vendor {
  id: string;
  fbPageName: string;
  fbPageLink: string;
  founderFbLink: string;
  founderPhone: string;
  location: string;
  tags: string[];
  notes: string;
}

export default function VendorPage() {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentVendorId, setCurrentVendorId] = useState<string | null>(null);
  
  // Form state
  const [formData, setFormData] = useState<Omit<Vendor, "id">>({
    fbPageName: "",
    fbPageLink: "",
    founderFbLink: "",
    founderPhone: "",
    location: "",
    tags: [],
    notes: ""
  });

  // Tag input state
  const [tagInput, setTagInput] = useState("");
  const [showTagSuggestions, setShowTagSuggestions] = useState(false);
  const tagInputRef = useRef<HTMLInputElement>(null);

  // Fetch vendors
  const fetchVendors = async () => {
    setIsLoading(true);
    try {
      const q = query(collection(db, "vendors"), orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(q);
      const vendorsData = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Vendor[];
      setVendors(vendorsData);
    } catch (error) {
      console.error("Error fetching vendors:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchVendors();
  }, []);

  // Derived state
  const allAvailableTags = useMemo(() => {
    const tagsSet = new Set<string>();
    vendors.forEach(v => v.tags?.forEach(tag => tagsSet.add(tag)));
    return Array.from(tagsSet);
  }, [vendors]);

  const filteredVendors = useMemo(() => {
    return vendors.filter(v => 
      v.fbPageName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.tags?.some(t => t.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }, [vendors, searchTerm]);

  const filteredTagSuggestions = useMemo(() => {
    return allAvailableTags.filter(tag => 
      tag.toLowerCase().includes(tagInput.toLowerCase()) && 
      !formData.tags.includes(tag)
    );
  }, [allAvailableTags, tagInput, formData.tags]);

  // Handlers
  const handleOpenModal = (vendor?: Vendor) => {
    if (vendor) {
      setFormData({
        fbPageName: vendor.fbPageName || "",
        fbPageLink: vendor.fbPageLink || "",
        founderFbLink: vendor.founderFbLink || "",
        founderPhone: vendor.founderPhone || "",
        location: vendor.location || "",
        tags: vendor.tags || [],
        notes: vendor.notes || ""
      });
      setIsEditing(true);
      setCurrentVendorId(vendor.id);
    } else {
      setFormData({
        fbPageName: "",
        fbPageLink: "",
        founderFbLink: "",
        founderPhone: "",
        location: "",
        tags: [],
        notes: ""
      });
      setIsEditing(false);
      setCurrentVendorId(null);
    }
    setTagInput("");
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      if (isEditing && currentVendorId) {
        await updateDoc(doc(db, "vendors", currentVendorId), {
          ...formData,
          updatedAt: serverTimestamp()
        });
      } else {
        await addDoc(collection(db, "vendors"), {
          ...formData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }
      await fetchVendors();
      handleCloseModal();
    } catch (error) {
      console.error("Error saving vendor:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Bạn có chắc chắn muốn xoá nhà cung cấp này không?")) {
      setIsLoading(true);
      try {
        await deleteDoc(doc(db, "vendors", id));
        await fetchVendors();
      } catch (error) {
        console.error("Error deleting vendor:", error);
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleAddTag = (tag: string) => {
    const trimmedTag = tag.trim();
    if (trimmedTag && !formData.tags.includes(trimmedTag)) {
      setFormData(prev => ({ ...prev, tags: [...prev.tags, trimmedTag] }));
    }
    setTagInput("");
    setShowTagSuggestions(false);
    tagInputRef.current?.focus();
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-neutral-900 tracking-tight">Quản lý Nhà cung cấp</h1>
          <p className="text-sm text-neutral-500 mt-1">Thông tin các đối tác sản phẩm decor</p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="w-full sm:w-auto bg-neutral-900 hover:bg-neutral-800 text-white px-5 py-2.5 rounded-xl font-medium flex items-center justify-center gap-2 transition-all shadow-sm hover:shadow active:scale-95"
        >
          <Plus className="h-5 w-5" />
          <span>Thêm Nhà cung cấp</span>
        </button>
      </div>

      <div className="bg-transparent sm:bg-white sm:rounded-2xl sm:shadow-sm sm:border sm:border-neutral-200 overflow-hidden">
        <div className="p-0 sm:p-4 mb-4 sm:mb-0 sm:border-b sm:border-neutral-200 bg-transparent sm:bg-neutral-50/50">
          <div className="relative max-w-md w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-neutral-400" />
            <input
              type="text"
              placeholder="Tìm kiếm theo tên, khu vực, hoặc tag..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 sm:py-2.5 bg-white border border-neutral-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all shadow-sm sm:shadow-none"
            />
          </div>
        </div>

        {/* Mobile View (Cards) */}
        <div className="block sm:hidden space-y-4">
          {isLoading && vendors.length === 0 ? (
            <div className="py-12 text-center bg-white rounded-xl border border-neutral-200">
              <Loader2 className="h-8 w-8 text-purple-500 animate-spin mx-auto mb-4" />
              <p className="text-neutral-500 text-sm">Đang tải dữ liệu...</p>
            </div>
          ) : filteredVendors.length === 0 ? (
            <div className="py-12 text-center text-neutral-500 bg-white rounded-xl border border-neutral-200">
              <Store className="h-12 w-12 text-neutral-300 mx-auto mb-3" />
              <p className="text-base font-medium text-neutral-900">Không tìm thấy nhà cung cấp</p>
              <p className="text-sm mt-1 px-4">Hãy thử thay đổi từ khóa hoặc thêm nhà cung cấp mới.</p>
            </div>
          ) : (
            filteredVendors.map((vendor) => (
              <div key={vendor.id} className="bg-white p-4 rounded-xl border border-neutral-200 shadow-sm relative">
                <div className="absolute top-4 right-4 flex items-center gap-1">
                  <button 
                    onClick={() => handleOpenModal(vendor)}
                    className="p-2 text-neutral-500 hover:text-blue-600 bg-neutral-50 rounded-lg transition-colors"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button 
                    onClick={() => handleDelete(vendor.id)}
                    className="p-2 text-neutral-500 hover:text-red-600 bg-neutral-50 rounded-lg transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                
                <div className="pr-20 mb-3">
                  <h3 className="font-semibold text-neutral-900 text-base">{vendor.fbPageName}</h3>
                  {vendor.fbPageLink && (
                    <a href={vendor.fbPageLink} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-500 hover:text-blue-600 flex items-center gap-1 mt-1 w-max">
                      <ExternalLink className="h-3.5 w-3.5" /> Xem Trang
                    </a>
                  )}
                </div>
                
                <div className="space-y-2 text-sm">
                  <div className="flex items-start gap-2">
                    <Phone className="h-4 w-4 text-neutral-400 shrink-0 mt-0.5" />
                    <div className="text-neutral-600">
                      {vendor.founderPhone || <span className="text-neutral-400 italic">Chưa có SĐT</span>}
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 text-neutral-400 shrink-0 mt-0.5" />
                    <div className="text-neutral-600">
                      {vendor.location || <span className="text-neutral-400 italic">Chưa cập nhật KV</span>}
                    </div>
                  </div>
                  
                  {vendor.founderFbLink && (
                     <div className="flex items-start gap-2">
                      <ExternalLink className="h-4 w-4 text-neutral-400 shrink-0 mt-0.5" />
                      <a href={vendor.founderFbLink} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">
                        FB Cá nhân
                      </a>
                    </div>
                  )}
                </div>

                {vendor.tags && vendor.tags.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-neutral-100 flex flex-wrap gap-1.5">
                    {vendor.tags.map(tag => (
                      <span key={tag} className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-purple-50 text-purple-700 border border-purple-100">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Desktop View (Table) */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-neutral-50/50 text-neutral-500 text-xs uppercase tracking-wider">
                <th className="px-6 py-4 font-medium">Tên Fanpage</th>
                <th className="px-6 py-4 font-medium">Thông tin Founder</th>
                <th className="px-6 py-4 font-medium">Khu vực</th>
                <th className="px-6 py-4 font-medium">Nhãn (Tags)</th>
                <th className="px-6 py-4 font-medium text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {isLoading && vendors.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <Loader2 className="h-8 w-8 text-purple-500 animate-spin mx-auto mb-4" />
                    <p className="text-neutral-500 text-sm">Đang tải dữ liệu...</p>
                  </td>
                </tr>
              ) : filteredVendors.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-neutral-500">
                    <Store className="h-12 w-12 text-neutral-300 mx-auto mb-3" />
                    <p className="text-base font-medium text-neutral-900">Không tìm thấy nhà cung cấp nào</p>
                    <p className="text-sm mt-1">Hãy thử thay đổi từ khóa hoặc thêm nhà cung cấp mới.</p>
                  </td>
                </tr>
              ) : (
                filteredVendors.map((vendor) => (
                  <tr key={vendor.id} className="hover:bg-neutral-50/50 transition-colors group bg-white">
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="font-medium text-neutral-900">{vendor.fbPageName}</span>
                        {vendor.fbPageLink && (
                          <a href={vendor.fbPageLink} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-500 hover:text-blue-600 flex items-center gap-1 mt-1 w-max">
                            <ExternalLink className="h-3 w-3" /> Xem Trang
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1.5">
                         {vendor.founderPhone && (
                          <div className="flex items-center gap-2 text-sm text-neutral-600">
                            <Phone className="h-3.5 w-3.5 text-neutral-400" />
                            {vendor.founderPhone}
                          </div>
                        )}
                        {vendor.founderFbLink && (
                          <a href={vendor.founderFbLink} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-500 hover:text-blue-600 flex items-center gap-1 w-max">
                            <ExternalLink className="h-3 w-3" /> FB Cá nhân
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-sm text-neutral-600">
                        <MapPin className="h-4 w-4 text-neutral-400" />
                        {vendor.location || <span className="text-neutral-400 italic">Chưa cập nhật</span>}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        {vendor.tags?.map(tag => (
                          <span key={tag} className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-purple-50 text-purple-700 border border-purple-100">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={() => handleOpenModal(vendor)}
                          className="p-1.5 text-neutral-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Sửa thông tin"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button 
                          onClick={() => handleDelete(vendor.id)}
                          className="p-1.5 text-neutral-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Xoá"
                        >
                          <Trash2 className="h-4 w-4" />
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

      {/* Modal / Drawer for Add/Edit */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-end">
          <div className="fixed inset-0 bg-neutral-900/40 backdrop-blur-sm transition-opacity" onClick={handleCloseModal} />
          
          <div className="relative w-full sm:max-w-md h-full bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
            <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-neutral-100 bg-white">
              <h2 className="text-lg font-bold text-neutral-900">
                {isEditing ? "Sửa thông tin" : "Thêm Nhà cung cấp mới"}
              </h2>
              <button onClick={handleCloseModal} className="p-2 text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100 rounded-full transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6 pb-24">
              <form id="vendor-form" onSubmit={handleSave} className="space-y-5">
                
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-neutral-700">Tên Fanpage <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    required
                    value={formData.fbPageName}
                    onChange={e => setFormData({...formData, fbPageName: e.target.value})}
                    className="w-full px-3 py-2.5 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all"
                    placeholder="VD: Lam Vy Decor"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-neutral-700">Link Fanpage</label>
                  <input
                    type="url"
                    value={formData.fbPageLink}
                    onChange={e => setFormData({...formData, fbPageLink: e.target.value})}
                    className="w-full px-3 py-2.5 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all"
                    placeholder="https://facebook.com/..."
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-neutral-700">SĐT Founder</label>
                    <input
                      type="tel"
                      value={formData.founderPhone}
                      onChange={e => setFormData({...formData, founderPhone: e.target.value})}
                      className="w-full px-3 py-2.5 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all"
                      placeholder="0901234567"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-neutral-700">Khu vực</label>
                    <input
                      type="text"
                      value={formData.location}
                      onChange={e => setFormData({...formData, location: e.target.value})}
                      className="w-full px-3 py-2.5 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all"
                      placeholder="VD: HCM, Hà Nội"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-neutral-700">Link FB Cá nhân Founder</label>
                  <input
                    type="url"
                    value={formData.founderFbLink}
                    onChange={e => setFormData({...formData, founderFbLink: e.target.value})}
                    className="w-full px-3 py-2.5 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all"
                    placeholder="https://facebook.com/..."
                  />
                </div>

                {/* Tags Field */}
                <div className="space-y-1.5 relative">
                  <label className="text-sm font-medium text-neutral-700 flex items-center gap-2">
                    Nhãn (Tags)
                  </label>
                  <div className="min-h-[44px] p-1.5 bg-neutral-50 border border-neutral-200 rounded-lg focus-within:bg-white focus-within:ring-2 focus-within:ring-purple-500/20 focus-within:border-purple-500 transition-all flex flex-wrap gap-1.5">
                    {formData.tags.map(tag => (
                      <span key={tag} className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium bg-purple-100 text-purple-700">
                        {tag}
                        <button type="button" onClick={() => handleRemoveTag(tag)} className="hover:text-purple-900 focus:outline-none p-0.5">
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    ))}
                    <input
                      ref={tagInputRef}
                      type="text"
                      value={tagInput}
                      onChange={(e) => {
                        setTagInput(e.target.value);
                        setShowTagSuggestions(true);
                      }}
                      onFocus={() => setShowTagSuggestions(true)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddTag(tagInput);
                        } else if (e.key === 'Backspace' && !tagInput && formData.tags.length > 0) {
                          handleRemoveTag(formData.tags[formData.tags.length - 1]);
                        }
                      }}
                      className="flex-1 min-w-[120px] bg-transparent border-none text-sm px-1 py-1 focus:outline-none focus:ring-0"
                      placeholder={formData.tags.length === 0 ? "Thêm tag..." : ""}
                    />
                  </div>

                  {/* Tag Suggestions Dropdown */}
                  {showTagSuggestions && (tagInput || filteredTagSuggestions.length > 0) && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-neutral-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                      {tagInput && !filteredTagSuggestions.includes(tagInput.trim()) && !formData.tags.includes(tagInput.trim()) && (
                        <button
                          type="button"
                          onClick={() => handleAddTag(tagInput)}
                          className="w-full text-left px-4 py-3 text-sm text-neutral-700 hover:bg-neutral-50 flex items-center gap-2"
                        >
                          <Plus className="h-4 w-4 text-purple-500" /> Tạo "{tagInput}"
                        </button>
                      )}
                      {filteredTagSuggestions.map(tag => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => handleAddTag(tag)}
                          className="w-full text-left px-4 py-3 text-sm text-neutral-700 hover:bg-neutral-50 flex items-center gap-2"
                        >
                          <Tag className="h-3.5 w-3.5 text-neutral-400" /> {tag}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-neutral-700">Ghi chú</label>
                  <textarea
                    value={formData.notes}
                    onChange={e => setFormData({...formData, notes: e.target.value})}
                    rows={4}
                    className="w-full px-3 py-2.5 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all resize-none"
                    placeholder="Thông tin bổ sung..."
                  />
                </div>

              </form>
            </div>

            <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-neutral-100 bg-white sm:bg-neutral-50 flex justify-end gap-3 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] sm:shadow-none">
              <button
                type="button"
                onClick={handleCloseModal}
                className="flex-1 sm:flex-none px-4 py-2.5 text-sm font-medium text-neutral-700 hover:text-neutral-900 bg-white border border-neutral-200 hover:bg-neutral-50 rounded-xl transition-colors"
              >
                Hủy
              </button>
              <button
                type="submit"
                form="vendor-form"
                disabled={isLoading}
                className="flex-1 sm:flex-none px-6 py-2.5 text-sm font-medium text-white bg-neutral-900 hover:bg-neutral-800 active:scale-95 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                {isEditing ? "Lưu thay đổi" : "Thêm Vendor"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
