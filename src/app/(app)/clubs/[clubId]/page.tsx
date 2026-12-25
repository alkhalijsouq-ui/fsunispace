"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Send,
  Mic,
  Square,
  Loader2,
  Users,
  UserPlus,
  X,
  Shield,
  UserMinus,
  MoreHorizontal,
  Pencil,
  Trash2,
  MessageSquare,
  Crown,
  BookOpen,
  Settings2,
  Activity,
  Volume2,
  Check,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { RealtimeChannel } from "@supabase/supabase-js";

interface ClubDetail {
  id: string;
  name: string;
  description: string;
  category: string;
  membership_type: string;
  created_by: string;
  cover_url?: string | null;
  logo_url?: string | null;
}

interface ClubMember {
  user_id: string;
  club_role: "member" | "moderator" | "owner";
  status: "pending" | "approved" | "rejected";
  joined_at: string;
  profiles?: { full_name: string } | null;
}

interface ClubMessage {
  id: string;
  sender_id: string;
  message_type: "text" | "audio";
  content: string | null;
  audio_path: string | null;
  audioUrl?: string;
  created_at: string;
  profiles?: { full_name: string } | null;
}

interface Presence {
  userId: string;
  name: string;
  state: "typing" | "recording";
}

const PANEL = "rounded-2xl border border-border bg-surface";
const FIELD =
  "w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#007FA4]/40";
const ICON_BTN =
  "rounded-lg p-2 hover:bg-[#007FA4]/10 hover:text-[#007FA4] cursor-pointer";

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

function Avatar({
  name,
  src,
  size = "h-10 w-10 text-sm",
}: {
  name: string;
  src?: string | null;
  size?: string;
}) {
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`${size} shrink-0 rounded-full object-cover ring-2 ring-[#FDA62B] ring-offset-2 ring-offset-surface`}
      />
    );
  }
  return (
    <span
      className={`${size} grid shrink-0 place-items-center rounded-full bg-[#007FA4] font-semibold text-white ring-2 ring-[#FDA62B] ring-offset-2 ring-offset-surface`}
    >
      {initials(name)}
    </span>
  );
}

export default function ClubDetailPage() {
  const { clubId } = useParams<{ clubId: string }>();
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [club, setClub] = useState<ClubDetail | null>(null);
  const [members, setMembers] = useState<ClubMember[]>([]);
  const [messages, setMessages] = useState<ClubMessage[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const [loading, setLoading] = useState(true);

  // Navigation & Modals
  const [activeSection, setActiveSection] = useState<"discussion" | "members" | "settings">("discussion");
  const [sortBy, setSortBy] = useState<"recent" | "popular">("recent");
  const [menuOpen, setMenuOpen] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [updatingLogo, setUpdatingLogo] = useState(false);
  const [presence, setPresence] = useState<Record<string, Presence>>({});

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTypingRef = useRef(0);

  const load = useCallback(async () => {
    if (!clubId) return;
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    setCurrentUserId(user?.id ?? null);

    const [{ data: clubData }, { data: memberData }, { data: msgData }] =
      await Promise.all([
        supabase
          .from("clubs")
          .select("id, name, description, category, membership_type, created_by, cover_url, logo_url")
          .eq("id", clubId)
          .single(),
        supabase
          .from("club_members")
          .select("user_id, club_role, status, joined_at, profiles!club_members_user_id_fkey(full_name)")
          .eq("club_id", clubId)
          .order("joined_at", { ascending: true }),
        supabase
          .from("club_messages")
          .select("id, sender_id, message_type, content, audio_path, created_at, profiles!club_messages_sender_id_fkey(full_name)")
          .eq("club_id", clubId)
          .order("created_at", { ascending: false })
          .limit(100),
      ]);

    setClub((clubData as ClubDetail) ?? null);
    setMembers((memberData as unknown as ClubMember[]) ?? []);

    const raw = (msgData as unknown as ClubMessage[]) ?? [];
    const withAudio = await Promise.all(
      raw.map(async (m) => {
        if (m.message_type === "audio" && m.audio_path) {
          const { data } = await supabase.storage
            .from("club-audio")
            .createSignedUrl(m.audio_path, 3600);
          return { ...m, audioUrl: data?.signedUrl };
        }
        return m;
      })
    );
    setMessages(withAudio);
    setLoading(false);
  }, [clubId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!clubId) return;
    const supabase = createClient();
    const channel = supabase.channel(`club-presence-${clubId}`, {
      config: { broadcast: { self: false } },
    });
    channel
      .on("broadcast", { event: "presence" }, ({ payload }) => {
        const p = payload as { userId: string; name: string; state: "idle" | "typing" | "recording" };
        setPresence((prev) => {
          const next = { ...prev };
          if (p.state === "idle") delete next[p.userId];
          else next[p.userId] = { userId: p.userId, name: p.name, state: p.state };
          return next;
        });
      })
      .subscribe();
    channelRef.current = channel;
    return () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    };
  }, [clubId]);

  const broadcastPresence = useCallback(
    (state: "typing" | "recording" | "idle") => {
      if (!channelRef.current || !currentUserId) return;
      const me = members.find((m) => m.user_id === currentUserId);
      channelRef.current.send({
        type: "broadcast",
        event: "presence",
        payload: { userId: currentUserId, name: me?.profiles?.full_name ?? "Member", state },
      });
    },
    [currentUserId, members]
  );

  const handleTextChange = (v: string) => {
    setText(v);
    if (!v.trim()) return;
    const now = Date.now();
    if (now - lastTypingRef.current > 1500) {
      lastTypingRef.current = now;
      broadcastPresence("typing");
    }
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => broadcastPresence("idle"), 2500);
  };

  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !clubId) return;
    setSending(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await supabase.from("club_messages").insert({
        club_id: clubId,
        sender_id: user.id,
        message_type: "text",
        content: text.trim(),
      });
      setText("");
      broadcastPresence("idle");
      load();
    }
    setSending(false);
  };

  const toggleRecording = async () => {
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      broadcastPresence("idle");
      return;
    }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const recorder = new MediaRecorder(stream);
    chunksRef.current = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    recorder.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunksRef.current, { type: "audio/webm" });
      setSending(true);
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user && clubId) {
        const audioPath = `${clubId}/${user.id}-${crypto.randomUUID()}.webm`;
        const { error: upErr } = await supabase.storage.from("club-audio").upload(audioPath, blob);
        if (!upErr) {
          await supabase.from("club_messages").insert({
            club_id: clubId,
            sender_id: user.id,
            message_type: "audio",
            audio_path: audioPath,
          });
          load();
        }
      }
      setSending(false);
    };
    mediaRecorderRef.current = recorder;
    recorder.start();
    setRecording(true);
    broadcastPresence("recording");
  };

  const deleteMessage = async (id: string) => {
    setMenuOpen(null);
    const supabase = createClient();
    await supabase.from("club_messages").delete().eq("id", id);
    setMessages((p) => p.filter((m) => m.id !== id));
  };

  const saveEdit = async (id: string) => {
    if (!editText.trim()) return;
    const supabase = createClient();
    await supabase.from("club_messages").update({ content: editText.trim() }).eq("id", id);
    setMessages((p) => p.map((m) => (m.id === id ? { ...m, content: editText.trim() } : m)));
    setEditingId(null);
    setEditText("");
  };

  const isCreator = Boolean(club && currentUserId && club.created_by === currentUserId);
  const myMembership = members.find((m) => m.user_id === currentUserId);
  const isManager =
    isCreator ||
    (myMembership?.status === "approved" &&
      (myMembership.club_role === "moderator" || myMembership.club_role === "owner"));

  const approved = members.filter((m) => m.status === "approved");
  const pending = members.filter((m) => m.status === "pending");
  const canChat = myMembership?.status === "approved" || isCreator;

  const typingUsers = useMemo(
    () => Object.values(presence).filter((p) => p.userId !== currentUserId && p.state === "typing"),
    [presence, currentUserId]
  );
  const recordingUsers = useMemo(
    () => Object.values(presence).filter((p) => p.userId !== currentUserId && p.state === "recording"),
    [presence, currentUserId]
  );

  const visibleMessages = useMemo(() => {
    const list = [...messages];
    if (sortBy === "popular") {
      return list.sort(
        (a, b) => (b.message_type === "audio" ? 1 : 0) - (a.message_type === "audio" ? 1 : 0)
      );
    }
    return list;
  }, [messages, sortBy]);

  const joinClub = async () => {
    if (!currentUserId || !club) return;
    const supabase = createClient();
    await supabase.from("club_members").insert({
      club_id: club.id,
      user_id: currentUserId,
      club_role: "member",
      status: club.membership_type === "approval" ? "pending" : "approved",
    });
    load();
  };

  const application = async (userId: string, status: "approved" | "rejected") => {
    if (!club || !isCreator) return;
    const supabase = createClient();
    await supabase.from("club_members").update({ status }).eq("club_id", club.id).eq("user_id", userId);
    load();
  };

  const toggleManager = async (userId: string, role: string) => {
    if (!club || !isCreator) return;
    const supabase = createClient();
    await supabase
      .from("club_members")
      .update({ club_role: role === "moderator" ? "member" : "moderator" })
      .eq("club_id", club.id)
      .eq("user_id", userId);
    load();
  };

  const removeMember = async (userId: string) => {
    if (!club || !isManager) return;
    const supabase = createClient();
    await supabase.from("club_members").delete().eq("club_id", club.id).eq("user_id", userId);
    load();
  };

  if (loading) {
    return (
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="space-y-4">
          <div className="h-48 animate-pulse rounded-2xl bg-surface-muted" />
          <div className="h-96 animate-pulse rounded-2xl bg-surface-muted" />
        </div>
        <div className="hidden h-[400px] animate-pulse rounded-2xl bg-surface-muted lg:block" />
      </div>
    );
  }

  if (!club) {
    return (
      <div className="mx-auto max-w-xl space-y-4 px-4 py-10">
        <Link href="/clubs" className="inline-flex items-center gap-1.5 text-sm text-foreground-secondary hover:text-[#007FA4]">
          <ArrowLeft className="h-4 w-4" /> Back to Clubs
        </Link>
        <div className={`${PANEL} space-y-2 py-12 text-center`}>
          <MessageSquare className="mx-auto h-10 w-10 text-[#007FA4]" />
          <p className="font-semibold">Club not found</p>
          <p className="text-sm text-foreground-secondary">It may have been removed or the link is wrong.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_280px]">
      {/* ================= MAIN COLUMN ================= */}
      <main className="min-w-0 space-y-5">
        <Link href="/clubs" className="inline-flex items-center gap-1.5 text-sm text-foreground-secondary hover:text-[#007FA4]">
          <ArrowLeft className="h-4 w-4" /> Back to Clubs
        </Link>

        {/* Clean Cover Header */}
        <section className="overflow-hidden rounded-2xl border border-border bg-surface">
          <div className="relative h-36 w-full bg-[#102B38] bg-[radial-gradient(rgba(255,255,255,.12)_1px,transparent_1px)] [background-size:24px_24px]">
            {club.cover_url && (
              <img src={club.cover_url} alt="" className="absolute inset-0 h-full w-full object-cover opacity-60" />
            )}
          </div>
          <div className="relative px-6 pb-5 pt-4">
            <div className="-mt-12 flex flex-wrap items-end justify-between gap-4">
              <div className="flex items-end gap-4">
                <Avatar name={club.name} src={club.logo_url} size="h-20 w-20 text-2xl" />
                <div className="pb-1">
                  <h1 className="text-2xl font-extrabold tracking-tight">{club.name}</h1>
                  <p className="mt-0.5 text-xs text-foreground-secondary">
                    {club.category} · {approved.length} member{approved.length !== 1 ? "s" : ""}
                    {club.membership_type === "approval" && " · Approval required"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {!myMembership && currentUserId && (
                  <button
                    onClick={joinClub}
                    className="flex h-10 items-center gap-2 rounded-xl bg-[#FDA62B] px-4 text-sm font-semibold text-slate-900 hover:brightness-95 cursor-pointer"
                  >
                    <UserPlus className="h-4 w-4" />
                    {club.membership_type === "approval" ? "Request to join" : "Join club"}
                  </button>
                )}
                {myMembership?.status === "pending" && (
                  <span className="flex h-10 items-center gap-1.5 rounded-xl border border-[#FDA62B]/50 bg-[#FDA62B]/10 px-4 text-sm font-semibold text-[#FDA62B]">
                    <Shield className="h-4 w-4" /> Pending approval
                  </span>
                )}
              </div>
            </div>
            {club.description && (
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-foreground-secondary">
                {club.description}
              </p>
            )}
          </div>
        </section>

        {/* Minimal Metrics Strip */}
        <section className="grid grid-cols-3 divide-x divide-border rounded-2xl border border-border bg-surface text-center">
          <div className="p-3">
            <p className="text-lg font-extrabold">{approved.length}</p>
            <p className="text-xs text-foreground-secondary">Members</p>
          </div>
          <div className="p-3">
            <p className="text-lg font-extrabold">{messages.length}</p>
            <p className="text-xs text-foreground-secondary">Messages</p>
          </div>
          <div className="p-3">
            <p className="text-lg font-extrabold">{messages.filter((m) => m.message_type === "audio").length}</p>
            <p className="text-xs text-foreground-secondary">Voice notes</p>
          </div>
        </section>

        {/* Clean Navigation Tabs */}
        <div className="flex items-center justify-between border-b border-border">
          <div className="flex gap-6">
            {(["discussion", "members"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveSection(tab)}
                className={`-mb-px border-b-[3px] pb-2 text-sm font-semibold capitalize cursor-pointer ${
                  activeSection === tab
                    ? "border-[#FDA62B] text-[#007FA4]"
                    : "border-transparent text-foreground-secondary hover:text-foreground"
                }`}
              >
                {tab}
              </button>
            ))}
            {isManager && (
              <button
                onClick={() => setActiveSection("settings")}
                className={`-mb-px flex items-center gap-1.5 border-b-[3px] pb-2 text-sm font-semibold capitalize cursor-pointer ${
                  activeSection === "settings"
                    ? "border-[#FDA62B] text-[#007FA4]"
                    : "border-transparent text-foreground-secondary hover:text-foreground"
                }`}
              >
                <Settings2 className="h-4 w-4" /> Settings
              </button>
            )}
          </div>

          {activeSection === "discussion" && (
            <div className="flex gap-4 text-xs font-semibold">
              {(["recent", "popular"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setSortBy(s)}
                  className={`capitalize cursor-pointer ${sortBy === s ? "text-[#007FA4]" : "text-foreground-secondary"}`}
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ================= VIEWS ================= */}
        {activeSection === "settings" && isManager && (
          <section className={`${PANEL} space-y-4 p-5`}>
            <h2 className="text-base font-bold">Club settings</h2>
            <p className="text-sm text-foreground-secondary">
              Update the club&apos;s profile image. Only club managers can change this.
            </p>
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-background/50 p-6 text-center transition-colors hover:border-[#007FA4]/50">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#007FA4]/10 text-[#007FA4]">
                {updatingLogo ? <Loader2 className="h-5 w-5 animate-spin" /> : <Settings2 className="h-5 w-5" />}
              </span>
              <span className="text-sm font-medium">
                {updatingLogo ? "Uploading new logo…" : "Click to upload a new club logo (PNG, JPG, WebP)"}
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={updatingLogo}
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file || !club) return;
                  setUpdatingLogo(true);
                  const supabase = createClient();
                  const ext = file.name.split(".").pop() ?? "png";
                  const path = `clubs/${club.id}-${crypto.randomUUID()}.${ext}`;
                  const { error: upErr } = await supabase.storage.from("avatars").upload(path, file);
                  if (!upErr) {
                    const { data: pub } = supabase.storage.from("avatars").getPublicUrl(path);
                    await supabase.from("clubs").update({ logo_url: pub.publicUrl }).eq("id", club.id);
                    load();
                  }
                  setUpdatingLogo(false);
                }}
              />
            </label>
          </section>
        )}

        {activeSection === "members" && (
          <section className={`${PANEL} p-5 space-y-5`}>
            {isCreator && pending.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#FDA62B]">
                  Pending requests ({pending.length})
                </p>
                <div className="space-y-2">
                  {pending.map((m) => {
                    const name = m.profiles?.full_name ?? "Student";
                    return (
                      <div key={m.user_id} className="flex items-center gap-3 rounded-xl border border-border p-3">
                        <Avatar name={name} size="h-9 w-9 text-xs" />
                        <span className="flex-1 truncate text-sm font-medium">{name}</span>
                        <button
                          onClick={() => application(m.user_id, "approved")}
                          className="rounded-lg bg-[#007FA4] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#006887] cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => application(m.user_id, "rejected")}
                          className="rounded-lg border border-danger/40 px-3 py-1.5 text-xs font-semibold text-danger hover:bg-danger/10 cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-4 border-b border-border" />
              </div>
            )}

            {approved.length === 0 ? (
              <p className="py-6 text-center text-sm text-foreground-secondary">No members yet.</p>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {approved.map((m) => {
                  const name = m.profiles?.full_name ?? "Member";
                  const role =
                    m.user_id === club.created_by
                      ? "Creator"
                      : m.club_role === "moderator"
                      ? "Manager"
                      : "Member";
                  return (
                    <div
                      key={m.user_id}
                      className="relative flex flex-col items-center rounded-2xl border border-border bg-background p-4 text-center"
                    >
                      <Avatar name={name} size="h-12 w-12 text-sm" />
                      <p className="mt-2 w-full truncate text-sm font-semibold">{name}</p>
                      <p className="text-xs text-foreground-secondary">{role}</p>
                      {m.user_id === club.created_by && (
                        <Crown className="absolute right-3 top-3 h-4 w-4 text-[#FDA62B]" />
                      )}
                      <div className="mt-3 flex gap-1">
                        {isCreator && m.user_id !== club.created_by && (
                          <button
                            onClick={() => toggleManager(m.user_id, m.club_role)}
                            className={ICON_BTN}
                            aria-label={m.club_role === "moderator" ? "Revoke manager" : "Make manager"}
                          >
                            <Shield className="h-4 w-4" />
                          </button>
                        )}
                        {isManager && m.user_id !== club.created_by && m.user_id !== currentUserId && (
                          <button
                            onClick={() => removeMember(m.user_id)}
                            className={`${ICON_BTN} hover:bg-danger/10 hover:text-danger`}
                            aria-label="Remove member"
                          >
                            <UserMinus className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {activeSection === "discussion" && (
          <section className="overflow-hidden rounded-2xl border border-border bg-surface">
            <div className="max-h-[520px] space-y-4 overflow-y-auto p-5">
              {visibleMessages.length === 0 ? (
                <div className="space-y-2 py-12 text-center">
                  <MessageSquare className="mx-auto h-10 w-10 text-[#007FA4]" />
                  <p className="font-semibold">No messages yet</p>
                  <p className="text-sm text-foreground-secondary">Start the conversation with your club.</p>
                </div>
              ) : (
                visibleMessages.map((m) => {
                  const mine = m.sender_id === currentUserId;
                  const author = m.profiles?.full_name ?? "Member";
                  const editing = editingId === m.id;
                  return (
                    <div key={m.id} className="group flex gap-3">
                      <Avatar name={author} size="h-9 w-9 text-xs" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2">
                          <span className="text-sm font-semibold">{author}</span>
                          {mine && (
                            <span className="rounded-full bg-[#007FA4]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#007FA4]">
                              You
                            </span>
                          )}
                          <time className="text-xs text-foreground-secondary">
                            {new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </time>
                          {mine && !editing && (
                            <div className="relative ml-auto">
                              <button
                                onClick={() => setMenuOpen(menuOpen === m.id ? null : m.id)}
                                aria-label="Message actions"
                                className="rounded p-1 text-foreground-secondary opacity-0 transition-opacity hover:bg-background group-hover:opacity-100 focus-visible:opacity-100 cursor-pointer"
                              >
                                <MoreHorizontal className="h-4 w-4" />
                              </button>
                              {menuOpen === m.id && (
                                <div
                                  className="absolute right-0 top-6 z-20 w-32 rounded-lg border border-border bg-surface p-1 shadow-lg"
                                  onMouseLeave={() => setMenuOpen(null)}
                                >
                                  {m.message_type === "text" && (
                                    <button
                                      onClick={() => {
                                        setEditingId(m.id);
                                        setEditText(m.content ?? "");
                                        setMenuOpen(null);
                                      }}
                                      className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs hover:bg-[#007FA4]/10 cursor-pointer"
                                    >
                                      <Pencil className="h-3.5 w-3.5" /> Edit
                                    </button>
                                  )}
                                  <button
                                    onClick={() => deleteMessage(m.id)}
                                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs text-danger hover:bg-danger/10 cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" /> Delete
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {editing ? (
                          <div className="mt-2 space-y-2">
                            <textarea
                              rows={2}
                              value={editText}
                              onChange={(e) => setEditText(e.target.value)}
                              className={`${FIELD} resize-none`}
                            />
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={() => {
                                  setEditingId(null);
                                  setEditText("");
                                }}
                                className="rounded-xl px-4 py-2 text-sm cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                onClick={() => saveEdit(m.id)}
                                className="rounded-xl bg-[#FDA62B] px-5 py-2 text-sm font-semibold text-slate-900 hover:brightness-95 cursor-pointer"
                              >
                                Save
                              </button>
                            </div>
                          </div>
                        ) : m.message_type === "text" ? (
                          <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">{m.content}</p>
                        ) : m.audioUrl ? (
                          <div className="mt-1 flex items-center gap-2">
                            <Volume2 className="h-4 w-4 shrink-0 text-[#007FA4]" />
                            <audio controls src={m.audioUrl} className="h-8 w-full max-w-[240px]" />
                          </div>
                        ) : (
                          <p className="mt-1 text-xs text-foreground-secondary">Audio message</p>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Presence */}
            {(typingUsers.length > 0 || recordingUsers.length > 0) && (
              <div className="flex items-center gap-2 border-t border-border px-5 py-2 text-xs text-foreground-secondary">
                {recordingUsers.length > 0 ? (
                  <>
                    <span className="h-2 w-2 animate-pulse rounded-full bg-[#FDA62B]" />
                    <span>
                      {recordingUsers.map((u) => u.name).join(", ")} {recordingUsers.length > 1 ? "are" : "is"} recording…
                    </span>
                  </>
                ) : (
                  <>
                    <span className="flex gap-0.5">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#007FA4] [animation-delay:-0.3s]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#007FA4] [animation-delay:-0.15s]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#007FA4]" />
                    </span>
                    <span>
                      {typingUsers.map((u) => u.name).join(", ")} {typingUsers.length > 1 ? "are" : "is"} typing…
                    </span>
                  </>
                )}
              </div>
            )}

            {/* Composer */}
            {canChat ? (
              <form onSubmit={handleSendText} className="flex items-center gap-2 border-t border-border p-3">
                <input
                  value={text}
                  onChange={(e) => handleTextChange(e.target.value)}
                  placeholder="Write a message…"
                  disabled={sending || recording}
                  className={`${FIELD} flex-1`}
                />
                <button
                  type="button"
                  onClick={toggleRecording}
                  disabled={sending}
                  aria-label={recording ? "Stop & send audio" : "Record audio message"}
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg border transition-colors cursor-pointer ${
                    recording
                      ? "border-danger bg-danger text-white"
                      : "border-border hover:border-[#007FA4]/50 hover:text-[#007FA4]"
                  }`}
                >
                  {recording ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>
                <button
                  type="submit"
                  disabled={sending || !text.trim()}
                  className="flex items-center gap-2 rounded-xl bg-[#FDA62B] px-5 py-2.5 text-sm font-semibold text-slate-900 hover:brightness-95 disabled:opacity-60 cursor-pointer"
                >
                  {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  <span className="hidden sm:inline">Send</span>
                </button>
              </form>
            ) : (
              <div className="border-t border-border p-4 text-center text-sm text-foreground-secondary">
                {myMembership?.status === "pending"
                  ? "Pending approval — you can chat once approved."
                  : "Join this club to join the discussion."}
              </div>
            )}
          </section>
        )}
      </main>

      {/* ================= CLEAN RIGHT RAIL ================= */}
      <aside className="hidden space-y-4 self-start lg:sticky lg:top-4 lg:block">
        <section className={`${PANEL} p-5`}>
          <h2 className="mb-3 font-semibold">Club highlights</h2>
          <ul className="space-y-3">
            {[
              { title: "Introduce yourself", text: "Say hello and share what you're studying." },
              { title: "Share study notes", text: "Upload TDs, TPs or exam summaries." },
              { title: "Record a voice note", text: "Explain a concept aloud for your peers." },
            ].map(({ title, text }) => (
              <li key={title} className="border-l-2 border-[#FDA62B] pl-3">
                <p className="text-sm font-medium">{title}</p>
                <span className="text-xs text-foreground-secondary">{text}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className={`${PANEL} p-5`}>
          <h2 className="mb-3 flex items-center gap-2 font-semibold">
            <Activity className="h-4 w-4 text-[#007FA4]" /> Recent activity
          </h2>
          {messages.length === 0 ? (
            <p className="text-sm text-foreground-secondary">No activity yet.</p>
          ) : (
            <ul className="space-y-3">
              {messages.slice(0, 4).map((m) => {
                const author = m.profiles?.full_name ?? "Member";
                return (
                  <li key={m.id} className="border-l-2 border-[#FDA62B] pl-3">
                    <p className="text-sm font-medium">
                      {author}{" "}
                      <span className="font-normal text-foreground-secondary">
                        {m.message_type === "audio" ? "sent a voice note" : "posted a message"}
                      </span>
                    </p>
                    <span className="text-xs text-foreground-secondary">
                      {new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-2xl bg-[#FDA62B] p-5 text-slate-900">
          <h2 className="flex items-center gap-2 font-semibold">
            <Shield className="h-4 w-4" /> Club etiquette
          </h2>
          <p className="mt-2 text-sm">
            Keep discussions respectful, cite your sources and help newcomers feel welcome.
          </p>
        </section>
      </aside>
    </div>
  );
}