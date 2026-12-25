"use client";

import { useState, useEffect, useCallback } from "react";
import { Ticket, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface AdminTicketItem {
  id: string;
  user_id: string;
  subject: string;
  category: string;
  description: string;
  status: "open" | "in_progress" | "waiting_for_student" | "resolved" | "closed";
  created_at: string;
  profiles?: { full_name: string; email: string } | null;
}

const STATUSES = [
  "open",
  "in_progress",
  "waiting_for_student",
  "resolved",
  "closed",
] as const;

export default function AdminTicketsPage() {
  const [tickets, setTickets] = useState<AdminTicketItem[]>([]);
  const [filter, setFilter] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    let query = supabase
      .from("support_tickets")
      .select(
        "id, user_id, subject, category, description, status, created_at, profiles!support_tickets_user_id_fkey(full_name, email)"
      )
      .order("created_at", { ascending: false })
      .limit(100);

    if (filter) query = query.eq("status", filter);

    const { data } = await query;
    setTickets((data as unknown as AdminTicketItem[]) ?? []);
    setLoading(false);
  }, [filter]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const handleStatusChange = async (ticketId: string, nextStatus: string) => {
    setUpdatingId(ticketId);
    const supabase = createClient();
    await supabase
      .from("support_tickets")
      .update({ status: nextStatus, updated_at: new Date().toISOString() })
      .eq("id", ticketId);
    setUpdatingId(null);
    loadTickets();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Ticket className="h-6 w-6 text-primary" />
            Support Tickets Receiver
          </h1>
          <p className="text-sm text-foreground-secondary mt-1">
            Review and manage all support tickets and feedback submitted by students.
          </p>
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="h-10 rounded-lg border border-border bg-surface px-3 text-sm"
        >
          <option value="">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replace(/_/g, " ")}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="h-40 rounded-xl bg-surface-muted animate-pulse" />
      ) : tickets.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-foreground-secondary">
            No support tickets found.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {tickets.map((t) => (
            <Card key={t.id}>
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <CardTitle className="text-base">{t.subject}</CardTitle>
                    <p className="text-xs text-foreground-secondary">
                      {t.profiles?.full_name ?? "Student"} ({t.profiles?.email ?? ""}) •{" "}
                      {new Date(t.created_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="capitalize">
                      {t.category.replace(/_/g, " ")}
                    </Badge>
                    <select
                      value={t.status}
                      disabled={updatingId === t.id}
                      onChange={(e) => handleStatusChange(t.id, e.target.value)}
                      className="h-8 rounded-lg border border-border bg-surface px-2 text-xs capitalize"
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s.replace(/_/g, " ")}
                        </option>
                      ))}
                    </select>
                    {updatingId === t.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-foreground-secondary whitespace-pre-wrap">
                  {t.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
