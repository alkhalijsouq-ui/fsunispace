"use client";

import { useState, useEffect, useCallback } from "react";
import {
  LifeBuoy,
  Ticket,
  Plus,
  Loader2,
  CheckCircle2,
  Clock,
  ShieldAlert,
  MessageSquare,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface TicketItem {
  id: string;
  subject: string;
  category: string;
  status: string;
  created_at: string;
}

const PANEL = "rounded-2xl rounded-bl-none border border-border bg-surface";
const FIELD =
  "w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#007FA4]/40";

const CATEGORY_LABELS: Record<string, string> = {
  technical: "Technical issue",
  account: "Account problem",
  resource_removal: "Resource removal request",
  academic_correction: "Academic info correction",
  admin_access: "Admin access application",
  general: "General inquiry",
};

const STATUS_STYLE: Record<string, string> = {
  open: "bg-[#FDA62B]/15 text-[#FDA62B]",
  pending: "bg-[#FDA62B]/15 text-[#FDA62B]",
  in_progress: "bg-[#007FA4]/15 text-[#007FA4]",
  resolved: "bg-[#12B886]/15 text-[#12B886]",
  closed: "bg-foreground-secondary/15 text-foreground-secondary",
};

const STATUS_ICON: Record<string, typeof Clock> = {
  open: Clock,
  pending: Clock,
  in_progress: Loader2,
  resolved: CheckCircle2,
  closed: CheckCircle2,
};

export default function SupportPage() {
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("technical");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    const { data, error: fetchError } = await supabase
      .from("support_tickets")
      .select("id, subject, category, status, created_at")
      .order("created_at", { ascending: false });
    if (fetchError) {
      setError(fetchError.message);
    } else {
      setError(null);
      setTickets(data ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) return;
    setSubmitting(true);
    setError(null);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setError("You need to be signed in to open a ticket.");
      setSubmitting(false);
      return;
    }

    const { error: insertError } = await supabase
      .from("support_tickets")
      .insert({
        user_id: user.id,
        subject: subject.trim(),
        category,
        description: description.trim(),
        status: "open",
      });

    if (insertError) {
      setError(insertError.message);
      setSubmitting(false);
      return;
    }

    if (category === "admin_access") {
      await supabase.from("admin_access_requests").insert({
        user_id: user.id,
        reason: description.trim(),
        status: "pending",
      });
    }

    setSubmitting(false);
    setShowNew(false);
    setSubject("");
    setCategory("technical");
    setDescription("");
    loadTickets();
  };

  const openCount = tickets.filter(
    (t) => t.status === "open" || t.status === "pending" || t.status === "in_progress"
  ).length;
  const resolvedCount = tickets.filter(
    (t) => t.status === "resolved" || t.status === "closed"
  ).length;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <header>
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg rounded-bl-none bg-[#007FA4] text-white">
            <LifeBuoy className="h-5 w-5" />
          </span>
          Support center.{" "}
          <span className="text-[#FDA62B]">We&apos;ve got you.</span>
        </h1>
        <p className="mt-1 text-sm text-foreground-secondary">
          Report a technical issue, request an academic correction, or apply for
          admin access.
        </p>
      </header>

      {/* Stat tiles */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl rounded-bl-none border border-border bg-[#E8F3FD] p-4">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#007FA4]/15 text-[#007FA4]">
            <Ticket className="h-4 w-4" />
          </span>
          <p className="mt-2 text-xl font-extrabold text-slate-900">
            {tickets.length}
          </p>
          <p className="text-xs text-slate-600">Total tickets</p>
        </div>
        <div className="rounded-2xl rounded-bl-none border border-border bg-[#FFF3E5] p-4">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#FDA62B]/20 text-[#FDA62B]">
            <Clock className="h-4 w-4" />
          </span>
          <p className="mt-2 text-xl font-extrabold text-slate-900">
            {openCount}
          </p>
          <p className="text-xs text-slate-600">Open</p>
        </div>
        <div className="col-span-2 rounded-2xl rounded-bl-none border border-border bg-[#E6F7F1] p-4 sm:col-span-1">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#12B886]/20 text-[#12B886]">
            <CheckCircle2 className="h-4 w-4" />
          </span>
          <p className="mt-2 text-xl font-extrabold text-slate-900">
            {resolvedCount}
          </p>
          <p className="text-xs text-slate-600">Resolved</p>
        </div>
      </section>

      {/* Action row */}
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-bold">
          <MessageSquare className="h-4 w-4 text-[#007FA4]" />
          Your tickets
        </h2>
        <button
          onClick={() => setShowNew(!showNew)}
          className="flex h-11 shrink-0 items-center gap-2 rounded-xl bg-[#FDA62B] px-5 text-sm font-semibold text-slate-900 hover:brightness-95 cursor-pointer"
        >
          {showNew ? (
            <>
              <X className="h-4 w-4" /> Close
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" /> New ticket
            </>
          )}
        </button>
      </div>

      {/* New ticket composer */}
      {showNew && (
        <section className={`${PANEL} p-5`}>
          <h3 className="text-base font-semibold">
            Open a support ticket.{" "}
            <span className="text-[#FDA62B]">We usually reply fast.</span>
          </h3>
          <form onSubmit={handleCreateTicket} className="mt-4 space-y-4">
            {error && (
              <p
                role="alert"
                className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
              >
                {error}
              </p>
            )}

            <div className="space-y-1.5">
              <label className="text-sm font-medium" htmlFor="subject">
                Subject
              </label>
              <input
                id="subject"
                required
                autoFocus
                placeholder="Short summary of your request"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className={FIELD}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium" htmlFor="category">
                Category
              </label>
              <select
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={FIELD}
              >
                <option value="technical">Technical issue</option>
                <option value="account">Account problem</option>
                <option value="resource_removal">
                  Resource removal request
                </option>
                <option value="academic_correction">
                  Academic info correction
                </option>
                <option value="admin_access">Admin access application</option>
                <option value="general">General inquiry</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium" htmlFor="description">
                Description
              </label>
              <textarea
                id="description"
                required
                rows={4}
                placeholder="Describe your request in detail..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={FIELD}
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNew(false)}
                className="rounded-xl px-4 py-2 text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex items-center gap-2 rounded-xl bg-[#007FA4] px-5 py-2 text-sm font-semibold text-white hover:bg-[#006887] disabled:opacity-60 cursor-pointer"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {submitting ? "Submitting…" : "Submit ticket"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Ticket list */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-20 animate-pulse rounded-2xl rounded-bl-none bg-surface-muted"
            />
          ))}
        </div>
      ) : tickets.length === 0 ? (
        <section className={`${PANEL} space-y-2 py-12 text-center`}>
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl rounded-bl-none bg-[#007FA4]/10 text-[#007FA4]">
            <Ticket className="h-6 w-6" />
          </span>
          <p className="font-semibold">No tickets yet</p>
          <p className="text-sm text-foreground-secondary">
            Open your first ticket and we&apos;ll help you out.
          </p>
        </section>
      ) : (
        <ul className="space-y-3">
          {tickets.map((t) => {
            const StatusIcon = STATUS_ICON[t.status] ?? Clock;
            return (
              <li
                key={t.id}
                className={`${PANEL} flex items-center justify-between gap-4 p-4 transition-colors hover:border-[#007FA4]/40`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg rounded-bl-none bg-[#007FA4]/10 text-[#007FA4]">
                    <Ticket className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {t.subject}
                    </p>
                    <p className="text-xs text-foreground-secondary">
                      {CATEGORY_LABELS[t.category] ??
                        t.category.replace(/_/g, " ")}{" "}
                      · {new Date(t.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <span
                  className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                    STATUS_STYLE[t.status] ??
                    "bg-foreground-secondary/15 text-foreground-secondary"
                  }`}
                >
                  <StatusIcon className="h-3.5 w-3.5" />
                  {t.status.replace(/_/g, " ")}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {/* Info note */}
      <section className="flex items-start gap-3 rounded-2xl rounded-bl-none border border-[#007FA4]/30 bg-[#E8F3FD] p-4 text-sm">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#007FA4]" />
        <div>
          <p className="font-semibold text-slate-900">
            Admin access applications
          </p>
          <p className="mt-1 text-slate-600">
            Choosing <strong>Admin access application</strong> also creates a
            request in the admin queue. You&apos;ll be notified once it&apos;s
            reviewed.
          </p>
        </div>
      </section>
    </div>
  );
}