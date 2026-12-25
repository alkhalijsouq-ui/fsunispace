"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { Users, Plus, Search, Loader2, X, ArrowRight, DoorOpen, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface ClubItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  membership_type: "open" | "approval";
  logo_url?: string | null;
}

const SUGGESTIONS = ["Programming", "Robotics", "AI", "Sports", "Reading"];
const PANEL = "rounded-2xl border border-border bg-surface";
const FIELD = "w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#007FA4]/40";
const chip = (on: boolean) =>
  `shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium cursor-pointer ${on ? "border-[#007FA4] bg-[#007FA4] text-white" : "border-border bg-surface hover:border-[#007FA4]"}`;

export default function ClubsPage() {
  const [clubs, setClubs] = useState<ClubItem[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Programming");
  const [description, setDescription] = useState("");
  const [membership, setMembership] = useState<ClubItem["membership_type"]>("open");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [isDraggingLogo, setIsDraggingLogo] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  const loadClubs = useCallback(async () => {
    let query = createClient()
      .from("clubs")
      .select("id, name, slug, description, category, membership_type, logo_url")
      .eq("status", "active")
      .order("name");
    if (search.trim()) query = query.ilike("name", `%${search.trim()}%`);
    const { data } = await query;
    setClubs((data as ClubItem[]) ?? []);
    setLoading(false);
  }, [search]);

  useEffect(() => {
    const t = setTimeout(loadClubs, 300);
    return () => clearTimeout(t);
  }, [loadClubs]);

  // Panel: focus the first field, close on Escape, lock page scroll
  useEffect(() => {
    if (!showCreate) return;
    const focus = setTimeout(() => nameRef.current?.focus(), 320);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setShowCreate(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(focus);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [showCreate]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Sign in to create a club.");
      // Keeps Arabic and accented letters in the slug
      const slug = name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/(^-|-$)/g, "");
      if (!slug) throw new Error("Use at least one letter or number in the name.");
      let logoUrl: string | null = null;
      if (logoFile) {
        const ext = logoFile.name.split(".").pop() ?? "png";
        const path = `clubs/${user.id}-${crypto.randomUUID()}.${ext}`;
        const { error: upErr } = await supabase.storage.from("avatars").upload(path, logoFile);
        if (!upErr) {
          const { data: pub } = supabase.storage.from("avatars").getPublicUrl(path);
          logoUrl = pub.publicUrl;
        }
      }

      const { data: createdClub, error: insertError } = await supabase
        .from("clubs")
        .insert({
          name: name.trim(),
          slug,
          description: description.trim(),
          category: category.trim(),
          membership_type: membership,
          logo_url: logoUrl,
          created_by: user.id,
          status: "active",
        })
        .select("id")
        .single();
      if (insertError) throw new Error(insertError.code === "23505" ? "A club with this name already exists." : insertError.message);

      if (createdClub) {
        await supabase.from("club_members").insert({
          club_id: createdClub.id,
          user_id: user.id,
          club_role: "owner",
          status: "approved",
        });
      }

      setShowCreate(false);
      setName("");
      setDescription("");
      setLogoFile(null);
      loadClubs();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't create the club.");
    } finally {
      setCreating(false);
    }
  };

  const categories = [...new Set(clubs.map((c) => c.category))].sort();
  const visible = clubs.filter((c) => !filter || c.category === filter);

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <header className="flex flex-col justify-between gap-4 rounded-3xl bg-[#007FA4] bg-[radial-gradient(#ffffff33_1px,transparent_1px)] bg-[size:16px_16px] p-6 text-white sm:flex-row sm:items-end sm:p-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">University clubs</h1>
          <p className="mt-1 text-sm">Find your people, join events and build things together.</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#FDA62B] px-4 py-2.5 text-sm font-semibold text-slate-900 hover:brightness-95 cursor-pointer">
          <Plus className="h-4 w-4" />Create club
        </button>
      </header>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-3 h-4 w-4 text-foreground-secondary" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search clubs" aria-label="Search clubs" className={`${FIELD} !bg-surface pl-10`} />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {["", ...categories].map((c) => (
          <button key={c} onClick={() => setFilter(c)} aria-pressed={filter === c} className={chip(filter === c)}>{c || "All clubs"}</button>
        ))}
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-52 animate-pulse rounded-2xl bg-surface-muted" />)}
        </div>
      ) : visible.length === 0 ? (
        <div className={`${PANEL} space-y-2 py-14 text-center`}>
          <Users className="mx-auto h-10 w-10 text-[#007FA4]" />
          <p className="font-semibold">No clubs found</p>
          <p className="text-sm text-foreground-secondary">Try another search, or create the first one.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((club) => (
            <Link key={club.id} href={`/clubs/${club.id}`} className={`${PANEL} group flex flex-col overflow-hidden transition hover:-translate-y-1 hover:border-[#007FA4] hover:shadow-lg`}>
              <div className="h-16 bg-[#007FA4] bg-[repeating-linear-gradient(135deg,#ffffff1f_0_8px,transparent_8px_20px)]" />
              <div className="flex flex-1 flex-col px-5 pb-5">
                {club.logo_url ? (
                  <img src={club.logo_url} alt={club.name} className="-mt-7 h-14 w-14 rounded-2xl border-4 border-surface object-cover bg-surface" />
                ) : (
                  <span className="-mt-7 grid h-14 w-14 place-items-center rounded-2xl border-4 border-surface bg-[#FDA62B] text-xl font-bold text-slate-900">{club.name.charAt(0).toUpperCase()}</span>
                )}
                <h2 className="mt-3 font-semibold">{club.name}</h2>
                <p className="text-xs font-semibold text-[#007FA4]">{club.category}</p>
                <p className="mt-2 line-clamp-3 flex-1 text-sm text-foreground-secondary">{club.description}</p>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs">
                  <span className="flex items-center gap-1.5 text-foreground-secondary">
                    {club.membership_type === "open" ? <DoorOpen className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
                    {club.membership_type === "open" ? "Open to all" : "Approval needed"}
                  </span>
                  <span className="flex items-center gap-1 font-semibold text-[#007FA4]">View club<ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" /></span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Slide-up panel */}
      <div className={`fixed inset-0 z-50 flex items-end justify-center transition-all duration-300 ${showCreate ? "visible" : "invisible"}`}>
        <div onClick={() => setShowCreate(false)} className={`absolute inset-0 bg-black/50 transition-opacity duration-300 ${showCreate ? "opacity-100" : "opacity-0"}`} />
        <div role="dialog" aria-modal="true" aria-labelledby="create-title"
          className={`relative max-h-[90dvh] w-[80%] overflow-y-auto rounded-t-3xl border border-border bg-surface p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-2xl transition-transform duration-300 ease-out motion-reduce:transition-none ${showCreate ? "translate-y-0" : "translate-y-full"}`}>
          <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-[#FDA62B]" />
          <div className="mb-4 flex items-center justify-between">
            <h2 id="create-title" className="text-xl font-bold">Create a club</h2>
            <button onClick={() => setShowCreate(false)} aria-label="Close" className="rounded-lg p-2 hover:bg-[#007FA4]/10 cursor-pointer"><X className="h-5 w-5" /></button>
          </div>
          <form onSubmit={handleCreate} className="space-y-4">
            {error && <p role="alert" className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">{error}</p>}
            <label className="block space-y-1.5 text-sm font-medium">
              <span>Club name</span>
              <input ref={nameRef} required placeholder="FSM Robotics Club" value={name} onChange={(e) => setName(e.target.value)} className={FIELD} />
            </label>
            <label className="block space-y-1.5 text-sm font-medium">
              <span>Category</span>
              <input required value={category} onChange={(e) => setCategory(e.target.value)} className={FIELD} />
            </label>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => <button key={s} type="button" onClick={() => setCategory(s)} className={chip(category === s)}>{s}</button>)}
            </div>
            <label className="block space-y-1.5 text-sm font-medium">
              <span>Description</span>
              <textarea required rows={3} placeholder="What is this club about?" value={description} onChange={(e) => setDescription(e.target.value)} className={FIELD} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              {(["open", "approval"] as const).map((m) => (
                <button key={m} type="button" onClick={() => setMembership(m)} aria-pressed={membership === m}
                  className={`rounded-xl border-2 p-3 text-left text-sm cursor-pointer ${membership === m ? "border-[#007FA4] bg-[#007FA4]/10" : "border-border"}`}>
                  <span className="block font-semibold">{m === "open" ? "Open" : "Approval"}</span>
                  <span className="text-xs text-foreground-secondary">{m === "open" ? "Anyone can join" : "You accept members"}</span>
                </button>
              ))}
            </div>
            <div className="space-y-1.5 text-sm font-medium">
              <span>Club Logo (optional)</span>
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingLogo(true);
                }}
                onDragLeave={() => setIsDraggingLogo(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingLogo(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file && file.type.startsWith("image/")) {
                    setLogoFile(file);
                  }
                }}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed p-4 text-center cursor-pointer transition-colors ${
                  isDraggingLogo
                    ? "border-[#007FA4] bg-[#007FA4]/5"
                    : "border-border bg-background/50 hover:border-[#007FA4]/50"
                }`}
              >
                <span className="text-xs font-medium">
                  {logoFile
                    ? logoFile.name
                    : "Drag & drop club logo here, or click to browse"}
                </span>
                <span className="text-[11px] font-normal text-foreground-secondary">
                  PNG, JPG, WEBP
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)}
                  className="hidden"
                />
              </label>
            </div>
            <button disabled={creating} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#007FA4] py-3 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-60 cursor-pointer">
              {creating && <Loader2 className="h-4 w-4 animate-spin" />}Create club
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}