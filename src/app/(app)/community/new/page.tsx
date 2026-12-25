"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  Check,
  ChevronDown,
  ImagePlus,
  Loader2,
  Send,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const MAX_IMAGES = 2;
const MAX_TOTAL_BYTES = 10 * 1024 * 1024; // 10 MB total for both images
const ACCEPTED = ["image/png", "image/jpeg", "image/webp"];

const PANEL = "rounded-2xl border border-border bg-surface";
const FIELD =
  "w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#007FA4]/40";
const ICON_BTN =
  "rounded-lg p-2 hover:bg-[#007FA4]/10 hover:text-[#007FA4] cursor-pointer";

interface PreviewImage {
  file: File;
  url: string;
}

function SubjectDropdown({
  value,
  onChange,
  categories,
}: {
  value: string;
  onChange: (v: string) => void;
  categories: { id: string; name: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const options = [{ id: "", name: "Subject (optional)" }, ...categories];
  const selected = options.find((o) => o.id === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  useEffect(() => {
    if (open) {
      const idx = options.findIndex((o) => o.id === value);
      setActiveIndex(idx >= 0 ? idx : 0);
    }
  }, [open, value, options]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      setOpen(false);
      buttonRef.current?.focus();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActiveIndex((i) => Math.min(i + 1, options.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" || e.key === " ") {
      if (open) {
        e.preventDefault();
        onChange(options[activeIndex].id);
        setOpen(false);
      }
    }
  };

  return (
    <div ref={rootRef} className="relative" onKeyDown={handleKeyDown}>
      <button
        ref={buttonRef}
        type="button"
        id="category"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`${FIELD} flex items-center justify-between text-left cursor-pointer ${
          open ? "ring-2 ring-[#007FA4]/40" : ""
        }`}
      >
        <span className={selected.id ? "" : "text-foreground-secondary"}>
          {selected.name}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-foreground-secondary transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Subject"
          className="absolute z-20 mt-2 max-h-64 w-full overflow-y-auto rounded-xl border border-border bg-surface p-1 shadow-lg ring-1 ring-black/5"
        >
          {options.map((opt, idx) => {
            const isSelected = opt.id === value;
            const isActive = idx === activeIndex;
            return (
              <li
                key={opt.id || "none"}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => {
                  onChange(opt.id);
                  setOpen(false);
                }}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm ${
                  isActive ? "bg-[#007FA4]/10" : ""
                } ${isSelected ? "font-semibold text-[#007FA4]" : ""}`}
              >
                <span className="truncate">{opt.name}</span>
                {isSelected && <Check className="h-4 w-4 shrink-0 text-[#007FA4]" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function NewPostPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [images, setImages] = useState<PreviewImage[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [includePoll, setIncludePoll] = useState(false);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState(["", ""]);
  const [allowMultiple, setAllowMultiple] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("post_categories")
      .select("id, name")
      .eq("is_active", true)
      .order("name")
      .then(({ data }) => {
        if (data) setCategories(data);
      });
  }, []);

  useEffect(() => {
    return () => {
      images.forEach((img) => URL.revokeObjectURL(img.url));
    };
  }, [images]);

  const addFiles = useCallback(
    (incoming: File[]) => {
      if (incoming.length === 0) return;

      const validType = incoming.filter((f) => ACCEPTED.includes(f.type));
      if (validType.length !== incoming.length) {
        setError("Only PNG, JPEG, and WebP images are supported.");
      } else {
        setError(null);
      }

      const remaining = MAX_IMAGES - images.length;
      if (validType.length > remaining) {
        setError(`You can attach at most ${MAX_IMAGES} images per post.`);
      }

      const nextFiles = validType.slice(0, remaining);
      const nextPreviews: PreviewImage[] = nextFiles.map((file) => ({
        file,
        url: URL.createObjectURL(file),
      }));

      const combined = [...images, ...nextPreviews];
      const totalSize = combined.reduce((sum, img) => sum + img.file.size, 0);
      if (totalSize > MAX_TOTAL_BYTES) {
        nextPreviews.forEach((img) => URL.revokeObjectURL(img.url));
        setError("Total size of attached images must not exceed 10 MB.");
        return;
      }

      setImages(combined);
    },
    [images]
  );

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    addFiles(Array.from(e.target.files ?? []));
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    addFiles(Array.from(e.dataTransfer.files ?? []));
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

  const removeImage = (idx: number) => {
    setImages((prev) => {
      const target = prev[idx];
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSubmitting(true);
    setError(null);

    try {
      const cleanOptions = pollOptions.map((o) => o.trim()).filter(Boolean);
      if (includePoll && (!pollQuestion.trim() || cleanOptions.length < 2)) {
        setError("An academic poll requires a question and at least 2 options.");
        setSubmitting(false);
        return;
      }

      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const uploadedAttachments: {
        filePath: string;
        fileName: string;
        fileType: string;
        fileSize: number;
      }[] = [];

      for (const img of images) {
        const file = img.file;
        const ext = file.name.split(".").pop() ?? "png";
        const filePath = `${user.id}/${crypto.randomUUID()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("post-attachments")
          .upload(filePath, file);
        if (uploadError) throw uploadError;

        uploadedAttachments.push({
          filePath,
          fileName: file.name,
          fileType: file.type || "image/png",
          fileSize: file.size,
        });
      }

      const res = await fetch("/api/community/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          categoryId: categoryId || null,
          attachments: uploadedAttachments,
          poll: includePoll
            ? {
                question: pollQuestion.trim(),
                options: cleanOptions,
                allowMultiple,
              }
            : null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message ?? data.error ?? "Failed to publish post");
        setSubmitting(false);
        return;
      }

      router.push("/community");
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to publish post");
      setSubmitting(false);
    }
  };

  const totalBytes = images.reduce((sum, img) => sum + img.file.size, 0);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        href="/community"
        className="inline-flex items-center gap-1.5 text-sm text-foreground-secondary hover:text-[#007FA4]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Community
      </Link>

      <header>
        <h1 className="text-3xl font-bold tracking-tight">
          Create academic post.{" "}
          <span className="text-[#FDA62B]">Ask, share, discuss.</span>
        </h1>
        <p className="mt-1 text-sm text-foreground-secondary">
          Share a question, exercise, or study notes with your fellow FSM students.
        </p>
      </header>

      <section className={`${PANEL} p-5`}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <p
              role="alert"
              className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
            >
              {error}
            </p>
          )}

          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="title">
              Title
            </label>
            <input
              id="title"
              required
              autoFocus
              placeholder="Academic post title..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={FIELD}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="category">
              Subject
            </label>
            <SubjectDropdown
              value={categoryId}
              onChange={setCategoryId}
              categories={categories}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="content">
              Content
            </label>
            <textarea
              id="content"
              required
              rows={5}
              placeholder="Share your academic question, exercise, or study notes..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className={FIELD}
            />
          </div>

          {/* Image Attachments — drag & drop */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-sm font-medium">
                <ImagePlus className="h-4 w-4 text-[#007FA4]" />
                Attach images (max 2, 10 MB total)
              </label>
              <span className="text-xs text-foreground-secondary">
                {(totalBytes / (1024 * 1024)).toFixed(2)} / 10 MB
              </span>
            </div>

            <input
              ref={fileInputRef}
              id="images"
              type="file"
              accept={ACCEPTED.join(",")}
              multiple
              onChange={handleImageSelect}
              className="sr-only"
            />

            {images.length < MAX_IMAGES && (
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
                aria-label="Add images by clicking or dragging files here"
                className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
                  dragActive
                    ? "border-[#007FA4] bg-[#007FA4]/10"
                    : "border-border bg-background hover:border-[#007FA4]/60 hover:bg-[#007FA4]/5"
                }`}
              >
                <span
                  className={`grid h-10 w-10 place-items-center rounded-lg ${
                    dragActive
                      ? "bg-[#007FA4] text-white"
                      : "bg-[#007FA4]/10 text-[#007FA4]"
                  }`}
                >
                  <UploadCloud className="h-5 w-5" />
                </span>
                <p className="text-sm font-medium">
                  {dragActive ? "Drop images to upload" : "Drag & drop images here"}
                </p>
                <p className="text-xs text-foreground-secondary">
                  or click to browse — PNG, JPEG, WebP · up to {MAX_IMAGES} files
                </p>
              </div>
            )}

            {images.length > 0 && (
              <div className="grid grid-cols-2 gap-3 pt-1">
                {images.map((img, idx) => (
                  <div
                    key={idx}
                    className="group relative overflow-hidden rounded-xl border border-border bg-background"
                  >
                    <img
                      src={img.url}
                      alt={img.file.name}
                      className="h-28 w-full object-cover"
                    />
                    <button
                      type="button"
                      aria-label={`Remove ${img.file.name}`}
                      onClick={() => removeImage(idx)}
                      className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-lg bg-black/60 text-white opacity-0 transition-opacity hover:bg-danger group-hover:opacity-100 focus-visible:opacity-100 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                    <div className="flex items-center justify-between gap-2 px-2 py-1.5 text-xs">
                      <span className="truncate">{img.file.name}</span>
                      <span className="shrink-0 text-foreground-secondary">
                        {(img.file.size / (1024 * 1024)).toFixed(2)} MB
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Optional Academic Poll */}
          <div>
            <button
              type="button"
              onClick={() => setIncludePoll(!includePoll)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#007FA4] hover:underline cursor-pointer"
            >
              <BarChart3 className="h-4 w-4" />
              {includePoll ? "Remove poll" : "Add a poll"}
            </button>
          </div>

          {includePoll && (
            <div className="space-y-2 rounded-xl border border-dashed border-[#007FA4]/50 p-3">
              <input
                placeholder="Poll question"
                value={pollQuestion}
                onChange={(e) => setPollQuestion(e.target.value)}
                className={FIELD}
              />
              {pollOptions.map((opt, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    placeholder={`Option ${idx + 1}`}
                    value={opt}
                    onChange={(e) => {
                      const next = [...pollOptions];
                      next[idx] = e.target.value;
                      setPollOptions(next);
                    }}
                    className={FIELD}
                  />
                  {pollOptions.length > 2 && (
                    <button
                      type="button"
                      aria-label="Remove option"
                      onClick={() =>
                        setPollOptions(pollOptions.filter((_, i) => i !== idx))
                      }
                      className={ICON_BTN}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
              <div className="flex justify-between text-sm">
                <button
                  type="button"
                  disabled={pollOptions.length >= 6}
                  onClick={() => setPollOptions([...pollOptions, ""])}
                  className="font-medium text-[#007FA4] disabled:opacity-40 cursor-pointer"
                >
                  Add option
                </button>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowMultiple}
                    onChange={(e) => setAllowMultiple(e.target.checked)}
                    className="accent-[#007FA4]"
                  />
                  Allow multiple choices
                </label>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => router.push("/community")}
              className="rounded-xl px-4 py-2 text-sm cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 rounded-xl bg-[#FDA62B] px-5 py-2 text-sm font-semibold text-slate-900 hover:brightness-95 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              {submitting ? "Publishing…" : "Publish Post"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}