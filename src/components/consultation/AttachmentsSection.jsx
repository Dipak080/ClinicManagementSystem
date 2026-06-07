import { useState, useRef, useEffect, useCallback } from "react";
import { api } from "../../api";
import { useToast } from "../../context/ToastContext";
import { Paperclip, X, Upload, FileText, Image, File, Loader2, Eye } from "lucide-react";

// consultationId=null → create mode (files queued locally, not uploaded yet)
// consultationId=number → edit mode (files upload / delete immediately via API)
export default function AttachmentsSection({
  consultationId = null,
  pendingFiles = [],
  onPendingChange = null,
}) {
  const toast        = useToast();
  const fileInputRef = useRef(null);
  const dropZoneRef  = useRef(null);

  const [uploading,      setUploading]      = useState(false);
  const [existingFiles,  setExistingFiles]  = useState([]);
  const [existingLoaded, setExistingLoaded] = useState(false);
  const [deletingId,     setDeletingId]     = useState(null);
  const [dragOver,       setDragOver]       = useState(false);

  // Edit mode: load existing attachments once
  useEffect(() => {
    if (!consultationId || existingLoaded) return;
    setExistingLoaded(true);
    api.getAttachments(consultationId)
      .then(res => { if (res.status) setExistingFiles(res.data || []); })
      .catch(() => {});
  }, [consultationId, existingLoaded]);

  const processFiles = useCallback(async (files) => {
    if (!files.length) return;

    if (consultationId) {
      // Edit mode: upload immediately
      for (const file of files) {
        setUploading(true);
        try {
          const res = await api.uploadAttachment(consultationId, file);
          if (res.status) {
            setExistingFiles(prev => [...prev, res.data]);
          } else {
            toast.show(res.message || "Upload failed.", "error");
          }
        } catch {
          toast.show("Upload failed.", "error");
        } finally {
          setUploading(false);
        }
      }
    } else {
      // Create mode: queue locally
      const queued = files.map(f => ({
        id:        Date.now() + Math.random(),
        file:      f,
        file_name: f.name,
        file_size: f.size,
        file_type: f.type,
      }));
      onPendingChange?.(prev => [...prev, ...queued]);
    }
  }, [consultationId, onPendingChange, toast]);

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    processFiles(files);
  };

  // ── Drag-and-drop handlers ────────────────────────────────────────────────
  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    // Only clear if leaving the component entirely
    if (!dropZoneRef.current?.contains(e.relatedTarget)) {
      setDragOver(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files || []);
    processFiles(files);
  };

  // ── Delete / remove ───────────────────────────────────────────────────────
  const handleDeleteExisting = async (id) => {
    setDeletingId(id);
    try {
      const res = await api.deleteAttachment(id);
      if (res.status) {
        setExistingFiles(prev => prev.filter(f => f.id !== id));
      } else {
        toast.show(res.message || "Delete failed.", "error");
      }
    } catch {
      toast.show("Delete failed.", "error");
    } finally {
      setDeletingId(null);
    }
  };

  const handleRemovePending = (id) => {
    onPendingChange?.(prev => prev.filter(f => f.id !== id));
  };

  // ── Helpers ───────────────────────────────────────────────────────────────
  const fileIcon = (type) => {
    if (type?.startsWith("image/"))   return <Image    size={14} className="text-blue-500 shrink-0" />;
    if (type === "application/pdf")   return <FileText size={14} className="text-red-500 shrink-0" />;
    return                                   <File     size={14} className="text-slate-400 shrink-0" />;
  };

  const fmtSize = (bytes) => {
    if (!bytes) return "";
    if (bytes < 1024)        return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return                          `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const totalCount = existingFiles.length + pendingFiles.length;

  return (
    <div
      ref={dropZoneRef}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`transition-colors rounded-xl ${dragOver ? "ring-2 ring-blue-400 ring-offset-1 bg-blue-50/40" : ""}`}
    >
      {/* Header row */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-slate-800">Attachments</h2>
          {totalCount > 0 && (
            <span className="text-[11px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full font-medium">
              {totalCount}
            </span>
          )}
        </div>
        <label className="h-7 px-2.5 text-xs border border-dashed border-blue-400 text-blue-600 rounded-lg hover:bg-blue-50 flex items-center gap-1.5 transition-colors cursor-pointer select-none">
          {uploading
            ? <Loader2 size={12} className="animate-spin shrink-0" />
            : <Upload size={12} className="shrink-0" />
          }
          Upload File
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,.pdf,.doc,.docx"
            className="hidden"
            onChange={handleFileChange}
          />
        </label>
      </div>

      {/* Empty state / drop zone */}
      {totalCount === 0 && (
        <div
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl py-7 text-center cursor-pointer transition-colors
            ${dragOver
              ? "border-blue-400 bg-blue-50"
              : "border-slate-200 hover:border-blue-300 hover:bg-blue-50/30"
            }`}
        >
          <Paperclip size={20} className={`mx-auto mb-2 ${dragOver ? "text-blue-400" : "text-slate-300"}`} />
          <p className="text-xs text-slate-400">
            {dragOver ? "Drop files here" : "Drag & drop or click to upload"}
          </p>
          <p className="text-[11px] text-slate-300 mt-0.5">Images, PDF, Word · Max 10 MB each</p>
        </div>
      )}

      {/* File list — also acts as drop zone when files exist */}
      {totalCount > 0 && (
        <div className="space-y-1.5">
          {dragOver && (
            <div className="border-2 border-dashed border-blue-400 bg-blue-50 rounded-xl py-3 text-center">
              <p className="text-xs text-blue-500 font-medium">Drop to add files</p>
            </div>
          )}

          {existingFiles.map(f => (
            <div key={f.id} className="flex items-center gap-2.5 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl group">
              {fileIcon(f.file_type)}
              <span className="flex-1 text-xs text-slate-700 truncate min-w-0">{f.file_name}</span>
              {f.file_size && (
                <span className="text-[11px] text-slate-400 shrink-0">{fmtSize(f.file_size)}</span>
              )}
              <a
                href={f.file_url}
                target="_blank"
                rel="noreferrer"
                className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-blue-600 transition-all rounded shrink-0"
                title="View"
              >
                <Eye size={12} />
              </a>
              {deletingId === f.id
                ? <Loader2 size={12} className="animate-spin text-slate-400 shrink-0" />
                : (
                  <button
                    type="button"
                    onClick={() => handleDeleteExisting(f.id)}
                    className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-500 transition-all rounded shrink-0"
                    title="Delete"
                  >
                    <X size={12} />
                  </button>
                )
              }
            </div>
          ))}

          {pendingFiles.map(f => (
            <div key={f.id} className="flex items-center gap-2.5 px-3 py-2 bg-blue-50 border border-blue-200 rounded-xl group">
              {fileIcon(f.file_type)}
              <span className="flex-1 text-xs text-slate-700 truncate min-w-0">{f.file_name}</span>
              {f.file_size && (
                <span className="text-[11px] text-slate-400 shrink-0">{fmtSize(f.file_size)}</span>
              )}
              <span className="text-[11px] text-blue-500 shrink-0 font-medium italic">pending</span>
              <button
                type="button"
                onClick={() => handleRemovePending(f.id)}
                className="p-1 text-slate-400 hover:text-red-500 transition-colors rounded shrink-0"
                title="Remove"
              >
                <X size={12} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
