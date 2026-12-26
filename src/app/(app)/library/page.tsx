"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  BookOpen,
  Search,
  Upload,
  FileText,
  Download,
  Bookmark,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  X,
  Folder,
  Settings2,
  Trash2,
  ExternalLink,
  Eye,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface ResourceItem {
  id: string;
  title: string;
  description: string | null;
  file_path: string | null;
  external_url: string | null;
  file_type: string;
  file_size: number | null;
  module_id: string | null;
  uploader_id: string;
  professor_name: string | null;
  document_academic_year: string | null;
  verification_status: "community" | "verified" | "under_review" | "removed";
  download_count: number;
  created_at: string;
  resource_categories?: { name: string } | null;
  modules?: { code: string; name: string } | null;
  profiles?: { full_name: string } | null;
}

export default function LibraryPage() {
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedFiliere, setSelectedFiliere] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [filieres, setFilieres] = useState<{ id: string; code: string; name: string }[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [academicSession, setAcademicSession] = useState<string>("—");
  const [activeFolder, setActiveFolder] = useState<string | null>(null);
  const [selectedAssignedModuleId, setSelectedAssignedModuleId] = useState<string | null>(null);
  const [assignedModules, setAssignedModules] = useState<
    { id: string; module_id: string; status: string; modules?: { id: string; code: string; name: string } | null; semesters?: { name: string } | null }[]
  >([]);

  // Upload modal state
  const [showUpload, setShowUpload] = useState(false);
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadDesc, setUploadDesc] = useState("");
  const [uploadProf, setUploadProf] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadFiliere, setUploadFiliere] = useState("");
  const [uploadCategory, setUploadCategory] = useState("");
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [uploadLinkUrl, setUploadLinkUrl] = useState("");
  const [uploadModuleId, setUploadModuleId] = useState("");
  const [previewResource, setPreviewResource] = useState<{ title: string; url: string } | null>(null);

  const loadFilters = useCallback(async () => {
    const supabase = createClient();
    const [{ data: filData }, { data: catData }] = await Promise.all([
      supabase.from("filieres").select("id, code, name").eq("is_active", true).order("code"),
      supabase.from("resource_categories").select("id, name").order("name"),
    ]);
    if (filData) setFilieres(filData);
    if (catData) setCategories(catData);
  }, []);

  const loadResources = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    setCurrentUserId(user?.id ?? null);

    let query = supabase
      .from("resources")
      .select(
        "id, title, description, file_path, external_url, file_type, file_size, module_id, uploader_id, professor_name, document_academic_year, verification_status, download_count, created_at, resource_categories(name), modules(code, name), profiles!resources_uploader_id_fkey(full_name)"
      )
      .neq("verification_status", "removed")
      .order("created_at", { ascending: false })
      .limit(30);

    if (selectedFiliere) query = query.eq("filiere_id", selectedFiliere);
    if (selectedCategory) query = query.eq("category_id", selectedCategory);
    if (selectedAssignedModuleId) query = query.eq("module_id", selectedAssignedModuleId);
    if (search.trim()) {
      query = query.textSearch("search_vector", search.trim(), { type: "websearch" });
    }

    const { data, error: queryError } = await query;
    if (queryError && queryError.message.includes("external_url")) {
      let fallbackQuery = supabase
        .from("resources")
        .select(
          "id, title, description, file_path, file_type, file_size, module_id, uploader_id, professor_name, document_academic_year, verification_status, download_count, created_at, resource_categories(name), modules(code, name), profiles!resources_uploader_id_fkey(full_name)"
        )
        .neq("verification_status", "removed")
        .order("created_at", { ascending: false })
        .limit(30);

      if (selectedFiliere) fallbackQuery = fallbackQuery.eq("filiere_id", selectedFiliere);
      if (selectedCategory) fallbackQuery = fallbackQuery.eq("category_id", selectedCategory);
      if (selectedAssignedModuleId) fallbackQuery = fallbackQuery.eq("module_id", selectedAssignedModuleId);
      if (search.trim()) {
        fallbackQuery = fallbackQuery.textSearch("search_vector", search.trim(), { type: "websearch" });
      }
      const { data: fallbackData } = await fallbackQuery;
      setResources(
        ((fallbackData as unknown as ResourceItem[]) ?? []).map((r) => ({
          ...r,
          external_url: null,
        }))
      );
    } else {
      setResources((data as unknown as ResourceItem[]) ?? []);
    }
    setLoading(false);
  }, [selectedFiliere, selectedCategory, selectedAssignedModuleId, search]);

  useEffect(() => {
    loadFilters();
    fetch("/api/library/assignments")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.activeYear?.academic_session) {
          setAcademicSession(d.activeYear.academic_session);
        }
        if (d?.assignments) {
          setAssignedModules(d.assignments);
        }
      })
      .catch(() => {});
  }, [loadFilters]);

  useEffect(() => {
    loadResources();
  }, [loadResources]);

  const computeSha256 = async (file: File): Promise<string> => {
    const buffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setUploadFile(file);
    setDuplicateWarning(null);
    if (!file) return;

    const hash = await computeSha256(file);
    const supabase = createClient();
    const { data: existing } = await supabase
      .from("resources")
      .select("id, title")
      .eq("file_hash", hash)
      .limit(1)
      .maybeSingle();

    if (existing) {
      setDuplicateWarning(
        `A file with the exact same SHA-256 hash already exists: "${existing.title}".`
      );
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!uploadFile && !uploadLinkUrl.trim()) || !uploadTitle || !uploadFiliere || !uploadCategory) {
      setUploadError("Please provide a title, filière, category, and either a file or a link.");
      return;
    }
    setUploading(true);
    setUploadError(null);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      let filePath: string | null = null;
      let fileType = "link";
      let fileSize: number | null = null;
      let hash: string | null = null;

      if (uploadFile) {
        hash = await computeSha256(uploadFile);
        const ext = uploadFile.name.split(".").pop() ?? "pdf";
        const uniqueId = crypto.randomUUID().slice(0, 8);
        filePath = `resources/${user.id}/${uniqueId}-${hash.slice(0, 8)}.${ext}`;
        fileType = uploadFile.type || ext;
        fileSize = uploadFile.size;

        const { error: storageError } = await supabase.storage
          .from("academic-resources")
          .upload(filePath, uploadFile);

        if (storageError) throw storageError;
      }

      const insertPayload: Record<string, unknown> = {
        title: uploadTitle,
        description: uploadDesc || null,
        file_path: filePath,
        file_type: fileType,
        file_size: fileSize,
        file_hash: hash,
        filiere_id: uploadFiliere,
        module_id: uploadModuleId || selectedAssignedModuleId || null,
        category_id: uploadCategory,
        professor_name: uploadProf || null,
        uploader_id: user.id,
        verification_status: "community",
      };
      if (uploadLinkUrl.trim()) {
        insertPayload.external_url = uploadLinkUrl.trim();
      }

      let { error: insertError } = await supabase.from("resources").insert(insertPayload);

      if (insertError && insertError.message.includes("external_url")) {
        delete insertPayload.external_url;
        if (uploadLinkUrl.trim()) {
          insertPayload.description = uploadDesc
            ? `${uploadDesc}\n\nLink: ${uploadLinkUrl.trim()}`
            : `Link: ${uploadLinkUrl.trim()}`;
        }
        const retry = await supabase.from("resources").insert(insertPayload);
        insertError = retry.error;
      }

      if (insertError) throw insertError;

      setShowUpload(false);
      setUploadTitle("");
      setUploadDesc("");
      setUploadProf("");
      setUploadLinkUrl("");
      setUploadModuleId("");
      setUploadFile(null);
      loadResources();
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : (err as { message?: string })?.message ?? "Upload failed";
      setUploadError(msg);
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteResource = async (res: ResourceItem) => {
    const supabase = createClient();
    if (res.file_path) {
      await supabase.storage.from("academic-resources").remove([res.file_path]);
    }
    await supabase.from("resources").delete().eq("id", res.id);
    loadResources();
  };

  const handlePreviewPdf = async (res: ResourceItem) => {
    if (!res.file_path) return;
    const supabase = createClient();
    const { data, error } = await supabase.storage
      .from("academic-resources")
      .createSignedUrl(res.file_path, 3600);
    if (error || !data?.signedUrl) {
      setUploadError("Could not load PDF preview.");
      return;
    }
    setPreviewResource({ title: res.title, url: data.signedUrl });
  };

  const handleOpenResource = async (res: ResourceItem) => {
    if (res.external_url) {
      window.open(res.external_url, "_blank", "noopener,noreferrer");
      return;
    }
    if (res.file_path) {
      const supabase = createClient();
      const { data } = await supabase.storage
        .from("academic-resources")
        .createSignedUrl(res.file_path, 3600);
      if (data?.signedUrl) {
        window.open(data.signedUrl, "_blank", "noopener,noreferrer");
      }
    }
  };

  const formatBytes = (bytes: number | null) => {
    if (!bytes) return "External Link";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-primary" />
            Academic Library
          </h1>
          <p className="text-sm text-foreground-secondary mt-1">
            Cours, TD, TP, and Past Exams organized by Filière and Module.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link href="/library/modules">
            <Button variant="outline" className="gap-2">
              <Settings2 className="h-4 w-4" />
              Manage My Modules
            </Button>
          </Link>
          <Button onClick={() => setShowUpload(true)} className="gap-2">
            <Upload className="h-4 w-4" />
            Upload Resource
          </Button>
        </div>
      </div>

      {/* 4 Fixed Top-Level Library Folders */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 text-sm font-medium flex-wrap">
            <button
              type="button"
              onClick={() => {
                setActiveFolder(null);
                setSelectedAssignedModuleId(null);
              }}
              className={`hover:text-primary cursor-pointer ${
                !activeFolder ? "text-foreground font-semibold" : "text-foreground-secondary"
              }`}
            >
              Academic Library
            </button>
            {activeFolder && (
              <>
                <span className="text-foreground-secondary">/</span>
                <button
                  type="button"
                  onClick={() => setSelectedAssignedModuleId(null)}
                  className={`hover:text-primary cursor-pointer ${
                    !selectedAssignedModuleId ? "text-foreground font-semibold" : "text-foreground-secondary"
                  }`}
                >
                  {activeFolder}
                </button>
              </>
            )}
            {selectedAssignedModuleId && (
              <>
                <span className="text-foreground-secondary">/</span>
                <span className="text-foreground font-semibold">
                  {assignedModules.find((m) => m.module_id === selectedAssignedModuleId)?.modules?.code ?? "Module"}
                </span>
              </>
            )}
          </div>
          {activeFolder && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (selectedAssignedModuleId) {
                  setSelectedAssignedModuleId(null);
                } else {
                  setActiveFolder(null);
                }
              }}
            >
              ← Back
            </Button>
          )}
        </div>

        {!activeFolder ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {["Cours", "TD", "TP", "Examens précédents"].map((folder) => (
              <button
                key={folder}
                type="button"
                onClick={() => setActiveFolder(folder)}
                className="text-left rounded-xl border border-border bg-surface p-5 hover:border-primary/50 transition-colors cursor-pointer space-y-2"
              >
                <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                  <Folder className="h-5 w-5" />
                </div>
                <p className="font-semibold text-base">{folder}</p>
                <p className="text-xs text-foreground-secondary">
                  {assignedModules.length} assigned module(s)
                </p>
              </button>
            ))}
          </div>
        ) : assignedModules.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-foreground-secondary">
              No modules assigned yet. Use <strong>Manage My Modules</strong> to select your modules.
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {assignedModules.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedAssignedModuleId(m.module_id)}
                className={`text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                  selectedAssignedModuleId === m.module_id
                    ? "border-primary bg-primary/5"
                    : "border-border bg-surface hover:border-primary/40"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm flex items-center gap-2">
                    <Folder className="h-4 w-4 text-primary shrink-0" />
                    {m.modules?.code} — {m.modules?.name}
                  </span>
                  {m.semesters?.name && (
                    <Badge variant="default">{m.semesters.name}</Badge>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-secondary" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, professor..."
              className="pl-9"
            />
          </div>
          <select
            value={selectedFiliere}
            onChange={(e) => setSelectedFiliere(e.target.value)}
            className="h-10 rounded-lg border border-border bg-surface px-3 text-sm"
          >
            <option value="">All Filières</option>
            {filieres.map((f) => (
              <option key={f.id} value={f.id}>
                {f.code} — {f.name}
              </option>
            ))}
          </select>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="h-10 rounded-lg border border-border bg-surface px-3 text-sm"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </CardContent>
      </Card>

      {/* Resource List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-xl bg-surface-muted animate-pulse" />
          ))}
        </div>
      ) : resources.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-3">
            <FileText className="h-10 w-10 text-foreground-secondary mx-auto" />
            <p className="font-medium">No academic resources found</p>
            <p className="text-sm text-foreground-secondary">
              Be the first to share a Cours, TD, TP, or Past Exam for your module.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {resources.map((res) => (
            <Card key={res.id} className="flex flex-col justify-between">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base leading-snug">{res.title}</CardTitle>
                  {res.verification_status === "verified" ? (
                    <Badge variant="success" className="shrink-0 gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      Admin Verified
                    </Badge>
                  ) : res.verification_status === "under_review" ? (
                    <Badge variant="warning" className="shrink-0 gap-1">
                      <AlertTriangle className="h-3 w-3" />
                      Under Review
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="shrink-0">
                      Community
                    </Badge>
                  )}
                </div>
                {res.description && (
                  <p className="text-xs text-foreground-secondary line-clamp-2 mt-1">
                    {res.description}
                  </p>
                )}
              </CardHeader>
              <CardContent className="pt-0 flex items-center justify-between text-xs text-foreground-secondary">
                <div className="flex items-center gap-2 flex-wrap">
                  {res.resource_categories?.name && (
                    <Badge variant="default">{res.resource_categories.name}</Badge>
                  )}
                  <span>{formatBytes(res.file_size)}</span>
                  {res.professor_name && <span>• Prof. {res.professor_name}</span>}
                </div>
                <div className="flex items-center gap-1">
                  {currentUserId === res.uploader_id && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteResource(res)}
                      aria-label="Delete resource"
                      className="text-danger hover:bg-danger/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                  <Button variant="ghost" size="icon" aria-label="Bookmark">
                    <Bookmark className="h-4 w-4" />
                  </Button>
                  {!res.external_url &&
                    (res.file_type?.toLowerCase().includes("pdf") ||
                      res.file_path?.toLowerCase().endsWith(".pdf")) && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePreviewPdf(res)}
                        className="gap-1.5"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Preview</span>
                      </Button>
                    )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenResource(res)}
                    className="gap-1.5"
                  >
                    {res.external_url ? (
                      <ExternalLink className="h-3.5 w-3.5" />
                    ) : (
                      <Download className="h-3.5 w-3.5" />
                    )}
                    {res.external_url ? "Open Link" : "Download"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Upload Modal */}
      {showUpload && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <Card className="w-full max-w-lg">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Upload Academic Resource</CardTitle>
              <button
                onClick={() => setShowUpload(false)}
                className="p-1 rounded-lg hover:bg-surface-muted cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpload} className="space-y-4">
                {uploadError && (
                  <div className="p-3 rounded-lg bg-danger/10 text-danger text-sm">
                    {uploadError}
                  </div>
                )}
                {duplicateWarning && (
                  <div className="p-3 rounded-lg bg-warning/15 text-warning text-sm flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{duplicateWarning}</span>
                  </div>
                )}
                <Input
                  required
                  placeholder="Resource Title (e.g. Analyse 1 - Chapitre 3)"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                />
                <Input
                  placeholder="Professor Name (optional)"
                  value={uploadProf}
                  onChange={(e) => setUploadProf(e.target.value)}
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    required
                    value={uploadFiliere}
                    onChange={(e) => setUploadFiliere(e.target.value)}
                    className="h-10 rounded-lg border border-border bg-surface px-3 text-sm"
                  >
                    <option value="">Select Filière</option>
                    {filieres.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.code}
                      </option>
                    ))}
                  </select>
                  <select
                    required
                    value={uploadCategory}
                    onChange={(e) => setUploadCategory(e.target.value)}
                    className="h-10 rounded-lg border border-border bg-surface px-3 text-sm"
                  >
                    <option value="">Select Category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <Input
                  type="url"
                  placeholder="Or paste an external link (https://...)"
                  value={uploadLinkUrl}
                  onChange={(e) => setUploadLinkUrl(e.target.value)}
                />
                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingFile(true);
                  }}
                  onDragLeave={() => setIsDraggingFile(false)}
                  onDrop={async (e) => {
                    e.preventDefault();
                    setIsDraggingFile(false);
                    const file = e.dataTransfer.files?.[0] ?? null;
                    if (file) {
                      setUploadFile(file);
                      setDuplicateWarning(null);
                      const hash = await computeSha256(file);
                      const supabase = createClient();
                      const { data: existing } = await supabase
                        .from("resources")
                        .select("id, title")
                        .eq("file_hash", hash)
                        .limit(1)
                        .maybeSingle();
                      if (existing) {
                        setDuplicateWarning(
                          `A file with the exact same SHA-256 hash already exists: "${existing.title}".`
                        );
                      }
                    }
                  }}
                  className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed p-5 text-center cursor-pointer transition-colors ${
                    isDraggingFile
                      ? "border-primary bg-primary/5"
                      : "border-border bg-background/50 hover:border-primary/50"
                  }`}
                >
                  <Upload className="h-5 w-5 text-primary" />
                  <span className="text-xs font-medium">
                    {uploadFile
                      ? uploadFile.name
                      : "Drag & drop PDF, image, or document here, or click to browse"}
                  </span>
                  <span className="text-[11px] text-foreground-secondary">
                    PDF, DOCX, PPTX, PNG, JPG, WEBP • Max 70 MB
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg,.webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowUpload(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={uploading}>
                    {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
                    Upload
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
      {previewResource && (
        <div className="fixed inset-0 z-50 bg-background/85 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
          <div className="w-full max-w-5xl h-[88vh] rounded-2xl border border-border bg-surface shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-border">
              <h3 className="text-sm font-semibold truncate">{previewResource.title}</h3>
              <button
                type="button"
                onClick={() => setPreviewResource(null)}
                aria-label="Close PDF preview"
                className="p-1.5 rounded-lg text-foreground-secondary hover:bg-surface-muted hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <iframe
              src={previewResource.url}
              title={previewResource.title}
              className="w-full flex-1 bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
}
