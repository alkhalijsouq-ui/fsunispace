"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  Calendar,
  Download,
  CheckCircle2,
  Clock,
  Upload,
  History,
  Loader2,
  FileText,
  X,
  UploadCloud,
  Image as ImageIcon,
  Check,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const BUCKET = "timetables";
const ACCEPTED = ".pdf,.png,.jpg,.jpeg,.webp";

interface Version {
  id: string;
  version_number: number;
  file_path: string;
  file_type: string;
  created_at: string;
}

interface TimetableItem {
  id: string;
  group_section: string;
  academic_session: string;
  is_official: boolean;
  updated_at: string;
  filieres?: { code: string; name: string } | null;
  semesters?: { name: string } | null;
  timetable_versions?: Version[];
}

const PANEL = "rounded-2xl rounded-bl-none border border-border bg-surface";
const FIELD =
  "w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#007FA4]/40";

const formatDate = (d: string) =>
  new Date(d).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const isImage = (nameOrType: string) =>
  /image|\.(png|jpe?g|webp)$/i.test(nameOrType);

export default function TimetablesPage() {
  const [timetables, setTimetables] = useState<TimetableItem[]>([]);
  const [filieres, setFilieres] = useState<{ id: string; code: string; name: string }[]>([]);
  const [selectedFiliere, setSelectedFiliere] = useState("");
  const [source, setSource] = useState<"all" | "official" | "community">("all");
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Submit modal
  const [showSubmit, setShowSubmit] = useState(false);
  const [subFiliereId, setSubFiliereId] = useState("");
  const [subGroup, setSubGroup] = useState("All");
  const [subSession, setSubSession] = useState("2026-2027");
  const [subFile, setSubFile] = useState<File | null>(null);
  const [subPreview, setSubPreview] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [subError, setSubError] = useState<string | null>(null);
  const [subSuccess, setSubSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    createClient()
      .from("filieres")
      .select("id, code, name")
      .eq("is_active", true)
      .order("code")
      .then(({ data }) => data && setFilieres(data));
  }, []);

  // cleanup preview object URL
  useEffect(() => {
    return () => {
      if (subPreview) URL.revokeObjectURL(subPreview);
    };
  }, [subPreview]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    let query = createClient()
      .from("timetables")
      .select(
        "id, group_section, academic_session, is_official, updated_at, filieres(code, name), semesters(name), timetable_versions!timetable_versions_timetable_id_fkey(id, version_number, file_path, file_type, created_at)"
      )
      .order("updated_at", { ascending: false });
    if (selectedFiliere) query = query.eq("filiere_id", selectedFiliere);
    const { data, error: fetchError } = await query;
    if (fetchError) setError(fetchError.message);
    setTimetables((data as unknown as TimetableItem[]) ?? []);
    setLoading(false);
  }, [selectedFiliere]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const download = async (v: Version) => {
    setDownloading(v.id);
    setError(null);
    const { data, error: urlError } = await createClient()
      .storage.from(BUCKET)
      .createSignedUrl(v.file_path, 60, { download: true });
    if (urlError || !data)
      setError("Couldn't download this file. Try again in a moment.");
    else window.location.assign(data.signedUrl);
    setDownloading("");
  };

  const visible = timetables.filter(
    (t) => source === "all" || t.is_official === (source === "official")
  );
  const tabs = [{ id: "", code: "All filières", name: "All filières" }, ...filieres];

  const setFile = (file: File | null) => {
    if (subPreview) URL.revokeObjectURL(subPreview);
    if (!file) {
      setSubFile(null);
      setSubPreview(null);
      return;
    }
    setSubFile(file);
    setSubPreview(URL.createObjectURL(file));
    setSubError(null);
  };

  const validateAndSetFile = (file: File | null) => {
    if (!file) return;
    const valid =
      /\.(pdf|png|jpe?g|webp)$/i.test(file.name) ||
      ["application/pdf", "image/png", "image/jpeg", "image/webp"].includes(
        file.type
      );
    if (!valid) {
      setSubError("Only PDF, PNG, JPEG or WebP files are accepted.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setSubError("The file must not exceed 10 MB.");
      return;
    }
    setFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    validateAndSetFile(e.dataTransfer.files?.[0] ?? null);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!dragActive) setDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  };

  const closeModal = () => {
    if (submitting) return;
    setShowSubmit(false);
    setSubError(null);
    setSubSuccess(false);
  };

  const handleSubmitTimetable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subFiliereId || !subFile) {
      setSubError("Please select a filière and a timetable file (PDF or image).");
      return;
    }
    setSubmitting(true);
    setSubError(null);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const ext = subFile.name.split(".").pop() ?? "pdf";
      const filePath = `${user.id}/${crypto.randomUUID()}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from(BUCKET)
        .upload(filePath, subFile);
      if (uploadErr) throw uploadErr;

      const { data: tt, error: ttErr } = await supabase
        .from("timetables")
        .select("id")
        .eq("filiere_id", subFiliereId)
        .eq("group_section", subGroup.trim() || "All")
        .eq("academic_session", subSession.trim())
        .maybeSingle();

      if (ttErr) throw ttErr;

      if (!tt) {
        setSubError(
          "No timetable slot exists yet for this filière/session. Ask an admin to initialize it."
        );
        setSubmitting(false);
        return;
      }

      const { error: verErr } = await supabase.from("timetable_versions").insert({
        timetable_id: tt.id,
        version_number: Math.floor(Date.now() / 1000),
        file_path: filePath,
        file_type: subFile.type || ext,
        file_size: subFile.size,
        uploaded_by: user.id,
        is_official: false,
        status: "pending",
      });
      if (verErr) throw verErr;

      setSubSuccess(true);
      loadData();
      setTimeout(() => {
        setShowSubmit(false);
        setSubSuccess(false);
        setFile(null);
        setSubFiliereId("");
        setSubGroup("All");
        setSubSession("2026-2027");
      }, 900);
    } catch (err: unknown) {
      setSubError(
        err instanceof Error ? err.message : "Failed to submit timetable"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Header */}
      <header className="relative flex flex-col justify-between gap-4 overflow-hidden rounded-3xl bg-[#102B38] p-6 text-white sm:flex-row sm:items-end sm:p-8">
        <div
          className="absolute inset-0 bg-[radial-gradient(#007FA4_1px,transparent_1px)] [background-size:24px_24px]"
          aria-hidden="true"
        />
        <div className="relative">
          <h1 className="text-3xl font-bold tracking-tight">
            Timetables.{" "}
            <span className="text-[#FDA62B]">Every version kept.</span>
          </h1>
          <p className="mt-1 text-sm text-white/70">
            Official and student-submitted class schedules for FS Meknès.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowSubmit(true)}
          className="relative flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#FDA62B] px-4 py-2.5 text-sm font-semibold text-slate-900 hover:brightness-95 cursor-pointer"
        >
          <Upload className="h-4 w-4" /> Submit timetable
        </button>
      </header>

      {/* Filière pills */}
      <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Filière">
        {tabs.map((f) => (
          <button
            key={f.id}
            title={f.name}
            onClick={() => setSelectedFiliere(f.id)}
            aria-pressed={selectedFiliere === f.id}
            className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
              selectedFiliere === f.id
                ? "border-[#007FA4] bg-[#007FA4] text-white"
                : "border-border bg-surface hover:border-[#007FA4]"
            }`}
          >
            {f.code}
          </button>
        ))}
      </div>

      {/* Source tabs */}
      <div className="flex gap-6 border-b border-border">
        {(["all", "official", "community"] as const).map((s) => (
          <button
            key={s}
            onClick={() => setSource(s)}
            aria-pressed={source === s}
            className={`-mb-px border-b-[3px] pb-2 text-sm font-semibold capitalize transition-colors cursor-pointer ${
              source === s
                ? "border-[#FDA62B] text-[#007FA4]"
                : "border-transparent text-foreground-secondary hover:text-foreground"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
        >
          {error}
        </p>
      )}

      {/* Grid */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-2xl rounded-bl-none bg-surface-muted"
            />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className={`${PANEL} space-y-2 py-14 text-center`}>
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl rounded-bl-none bg-[#007FA4]/10 text-[#007FA4]">
            <Calendar className="h-6 w-6" />
          </span>
          <p className="font-semibold">No timetables here yet</p>
          <p className="text-sm text-foreground-secondary">
            Try another filière or source.
          </p>
        </div>
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-2">
          {visible.map((tt) => {
            const versions = [...(tt.timetable_versions ?? [])].sort(
              (a, b) => b.version_number - a.version_number
            );
            const [latest, ...older] = versions;
            return (
              <article
                key={tt.id}
                className={`${PANEL} overflow-hidden border-t-4 ${
                  tt.is_official ? "!border-t-[#007FA4]" : "!border-t-[#FDA62B]"
                }`}
              >
                <div className="space-y-4 p-5">
                  <div className="flex items-start gap-4">
                    <span className="grid h-14 min-w-14 place-items-center rounded-xl rounded-bl-none bg-[#007FA4]/10 px-2 font-bold text-[#007FA4]">
                      {tt.filieres?.code ?? "FSM"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate font-semibold">
                        {[tt.semesters?.name, tt.group_section]
                          .filter(Boolean)
                          .join(", ")}
                      </h2>
                      <p className="truncate text-sm text-foreground-secondary">
                        {tt.filieres?.name}
                      </p>
                      <p className="text-xs text-foreground-secondary">
                        Session {tt.academic_session}
                      </p>
                    </div>
                    <span
                      className={`flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                        tt.is_official
                          ? "bg-[#007FA4]/10 text-[#007FA4]"
                          : "bg-[#FDA62B]/15 text-[#FDA62B]"
                      }`}
                    >
                      {tt.is_official ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <Clock className="h-3 w-3" />
                      )}
                      {tt.is_official ? "Official" : "Community"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
                    <span className="text-xs text-foreground-secondary">
                      Updated {formatDate(tt.updated_at)}
                    </span>
                    <button
                      disabled={!latest || downloading === latest.id}
                      onClick={() => latest && download(latest)}
                      className="flex items-center gap-2 rounded-xl bg-[#007FA4] px-4 py-2 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50 cursor-pointer"
                    >
                      {latest && downloading === latest.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Download className="h-4 w-4" />
                      )}
                      {latest ? "Download latest" : "No file yet"}
                    </button>
                  </div>
                </div>
                {older.length > 0 && (
                  <details className="border-t border-border bg-background/60 px-5 py-3 text-sm">
                    <summary className="flex cursor-pointer items-center gap-2 font-medium">
                      <History className="h-4 w-4 text-[#007FA4]" />
                      Earlier versions ({older.length})
                    </summary>
                    <ul className="mt-2 space-y-1">
                      {older.map((v) => (
                        <li key={v.id}>
                          <button
                            onClick={() => download(v)}
                            disabled={downloading === v.id}
                            className="flex w-full items-center gap-2 rounded-lg p-2 text-left hover:bg-[#007FA4]/10 cursor-pointer"
                          >
                            <FileText className="h-4 w-4" />
                            <span className="flex-1">Version {v.version_number}</span>
                            <span className="text-xs text-foreground-secondary">
                              {formatDate(v.created_at)}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* ================= SUBMIT MODAL ================= */}
      {showSubmit && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-timetable-title"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl rounded-bl-none border border-border bg-surface shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal header */}
            <div className="flex items-start justify-between gap-3 border-b border-border p-5">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg rounded-bl-none bg-[#007FA4] text-white">
                  <Upload className="h-5 w-5" />
                </span>
                <div>
                  <h2
                    id="submit-timetable-title"
                    className="text-lg font-bold tracking-tight"
                  >
                    Submit a timetable
                  </h2>
                  <p className="text-xs text-foreground-secondary">
                    Shared with the community as a pending version.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close"
                className="grid h-8 w-8 place-items-center rounded-lg text-foreground-secondary hover:bg-background hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {subSuccess ? (
              <div className="flex flex-col items-center gap-2 p-10 text-center">
                <span className="grid h-14 w-14 place-items-center rounded-full bg-[#12B886]/15 text-[#12B886]">
                  <Check className="h-7 w-7" />
                </span>
                <p className="font-semibold">Timetable submitted</p>
                <p className="text-sm text-foreground-secondary">
                  It&apos;s now pending review. Thanks for helping!
                </p>
              </div>
            ) : (
              <form
                onSubmit={handleSubmitTimetable}
                className="space-y-4 p-5"
              >
                {subError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
                  >
                    {subError}
                  </p>
                )}

                <div className="space-y-1.5">
                  <label className="text-sm font-medium" htmlFor="sub-filiere">
                    Filière
                  </label>
                  <select
                    id="sub-filiere"
                    required
                    value={subFiliereId}
                    onChange={(e) => setSubFiliereId(e.target.value)}
                    className={FIELD}
                  >
                    <option value="">Select filière</option>
                    {filieres.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.code} — {f.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium" htmlFor="sub-session">
                      Academic session
                    </label>
                    <input
                      id="sub-session"
                      required
                      value={subSession}
                      onChange={(e) => setSubSession(e.target.value)}
                      placeholder="2026-2027"
                      className={FIELD}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium" htmlFor="sub-group">
                      Group / section
                    </label>
                    <input
                      id="sub-group"
                      value={subGroup}
                      onChange={(e) => setSubGroup(e.target.value)}
                      placeholder="All, G1…"
                      className={FIELD}
                    />
                  </div>
                </div>

                {/* Drag & drop zone */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium">
                      Timetable file
                    </label>
                    <span className="text-xs text-foreground-secondary">
                      PDF, PNG, JPEG, WebP · max 10 MB
                    </span>
                  </div>

                  <input
                    ref={fileInputRef}
                    id="sub-file"
                    type="file"
                    accept={ACCEPTED}
                    onChange={(e) => {
                      validateAndSetFile(e.target.files?.[0] ?? null);
                      e.target.value = "";
                    }}
                    className="sr-only"
                  />

                  {!subFile ? (
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => fileInputRef.current?.click()}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          fileInputRef.current?.click();
                        }
                      }}
                      onDrop={handleDrop}
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      aria-label="Add timetable file by clicking or dragging here"
                      className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
                        dragActive
                          ? "border-[#007FA4] bg-[#007FA4]/10"
                          : "border-border bg-background hover:border-[#007FA4]/60 hover:bg-[#007FA4]/5"
                      }`}
                    >
                      <span
                        className={`grid h-11 w-11 place-items-center rounded-xl rounded-bl-none ${
                          dragActive
                            ? "bg-[#007FA4] text-white"
                            : "bg-[#007FA4]/10 text-[#007FA4]"
                        }`}
                      >
                        <UploadCloud className="h-5 w-5" />
                      </span>
                      <p className="text-sm font-medium">
                        {dragActive
                          ? "Drop the file to attach"
                          : "Drag & drop your timetable here"}
                      </p>
                      <p className="text-xs text-foreground-secondary">
                        or click to browse
                      </p>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 rounded-xl border border-border bg-background p-3">
                      <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-[#007FA4]/10 text-[#007FA4]">
                        {subPreview && isImage(subFile.type || subFile.name) ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={subPreview}
                            alt={subFile.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <FileText className="h-5 w-5" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">
                          {subFile.name}
                        </p>
                        <p className="text-xs text-foreground-secondary">
                          {(subFile.size / (1024 * 1024)).toFixed(2)} MB
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFile(null)}
                        aria-label="Remove file"
                        className="grid h-8 w-8 place-items-center rounded-lg text-foreground-secondary hover:bg-danger/10 hover:text-danger cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={submitting}
                    className="rounded-xl px-4 py-2 text-sm cursor-pointer disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !subFile || !subFiliereId}
                    className="flex items-center gap-2 rounded-xl bg-[#FDA62B] px-5 py-2 text-sm font-semibold text-slate-900 hover:brightness-95 disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    {submitting ? "Submitting…" : "Submit timetable"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}