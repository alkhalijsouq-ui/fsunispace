"use client";

import { useState, useEffect, useCallback } from "react";
import { Users, Search, Loader2, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface UserRow {
  id: string;
  full_name: string;
  email: string;
  role: "student" | "admin";
  is_owner: boolean;
  is_suspended: boolean;
  created_at: string;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    let query = supabase
      .from("profiles")
      .select("id, full_name, email, role, is_owner, is_suspended, created_at")
      .order("created_at", { ascending: false })
      .limit(100);

    if (search.trim()) {
      query = query.or(
        `full_name.ilike.%${search.trim()}%,email.ilike.%${search.trim()}%`
      );
    }

    const { data, error: fetchErr } = await query;
    if (fetchErr) setError(fetchErr.message);
    setUsers((data as UserRow[]) ?? []);
    setLoading(false);
  }, [search]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleRoleChange = async (userId: string, role: "student" | "admin") => {
    setUpdatingId(userId);
    setError(null);
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, role }),
    });
    const data = await res.json();
    setUpdatingId(null);
    if (!res.ok) {
      setError(data.error ?? "Failed to update role");
      return;
    }
    loadUsers();
  };

  const handleDeleteUser = async (userId: string) => {
    setUpdatingId(userId);
    setError(null);
    const res = await fetch(`/api/admin/users?userId=${userId}`, {
      method: "DELETE",
    });
    const data = await res.json();
    setUpdatingId(null);
    if (!res.ok) {
      setError(data.error ?? "Failed to delete user");
      return;
    }
    loadUsers();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Users className="h-6 w-6 text-primary" />
          Users &amp; Roles Management
        </h1>
        <p className="text-sm text-foreground-secondary mt-1">
          View all registered users and assign student or admin roles.
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-secondary" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or email..."
          className="pl-9"
        />
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-danger/10 text-danger text-sm">{error}</div>
      )}

      {loading ? (
        <div className="h-40 rounded-xl bg-surface-muted animate-pulse" />
      ) : (
        <div className="space-y-2">
          {users.map((u) => (
            <Card key={u.id}>
              <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm">{u.full_name}</span>
                    {u.is_owner && <Badge variant="secondary">Owner</Badge>}
                    {u.is_suspended && <Badge variant="danger">Suspended</Badge>}
                  </div>
                  <p className="text-xs text-foreground-secondary truncate">{u.email}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={u.role}
                    disabled={updatingId === u.id || u.is_owner}
                    onChange={(e) =>
                      handleRoleChange(u.id, e.target.value as "student" | "admin")
                    }
                    className="h-9 rounded-lg border border-border bg-surface px-3 text-xs capitalize disabled:opacity-50"
                  >
                    <option value="student">student</option>
                    <option value="admin">admin</option>
                  </select>
                  {!u.is_owner && (
                    <button
                      type="button"
                      disabled={updatingId === u.id}
                      onClick={() => handleDeleteUser(u.id)}
                      className="p-2 rounded-lg text-danger hover:bg-danger/10 disabled:opacity-50 cursor-pointer"
                      title="Delete user"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                  {updatingId === u.id && <Loader2 className="h-4 w-4 animate-spin" />}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
