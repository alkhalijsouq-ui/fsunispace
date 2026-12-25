"use client";

import { useState } from "react";
import { BarChart3, CheckCircle2, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export interface PollOptionData {
  id: string;
  label: string;
  position: number;
  votes_count: number;
}

export interface PollData {
  id: string;
  question: string;
  description?: string | null;
  allow_multiple: boolean;
  allow_vote_change: boolean;
  is_anonymous: boolean;
  is_closed: boolean;
  expires_at?: string | null;
  poll_options: PollOptionData[];
}

export function PollCard({
  poll,
  onVoted,
}: {
  poll: PollData;
  onVoted?: () => void;
}) {
  const [votingId, setVotingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isExpired =
    poll.is_closed ||
    (poll.expires_at ? new Date(poll.expires_at) <= new Date() : false);

  const sortedOptions = [...(poll.poll_options ?? [])].sort(
    (a, b) => a.position - b.position
  );
  const totalVotes = sortedOptions.reduce((sum, o) => sum + (o.votes_count ?? 0), 0);

  const handleVote = async (optionId: string) => {
    if (isExpired || votingId) return;
    setVotingId(optionId);
    setError(null);

    try {
      const res = await fetch("/api/community/polls/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pollId: poll.id, optionId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to record vote");
      } else {
        onVoted?.();
      }
    } catch {
      setError("Network error while voting");
    } finally {
      setVotingId(null);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-background/60 p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1">
          <p className="text-sm font-semibold flex items-center gap-1.5">
            <BarChart3 className="h-4 w-4 text-primary shrink-0" />
            {poll.question}
          </p>
          {poll.description && (
            <p className="text-xs text-foreground-secondary">{poll.description}</p>
          )}
        </div>
        <Badge variant={isExpired ? "outline" : "default"} className="shrink-0 text-[11px]">
          {isExpired ? "Closed" : poll.allow_multiple ? "Multi-choice" : "Single choice"}
        </Badge>
      </div>

      {error && (
        <p className="text-xs text-danger bg-danger/10 px-2.5 py-1.5 rounded-md">
          {error}
        </p>
      )}

      <div className="space-y-2">
        {sortedOptions.map((opt) => {
          const pct = totalVotes > 0 ? Math.round((opt.votes_count / totalVotes) * 100) : 0;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={isExpired || votingId !== null}
              onClick={() => handleVote(opt.id)}
              className="relative w-full text-left rounded-lg border border-border bg-surface px-3 py-2 text-sm overflow-hidden hover:border-primary/50 transition-colors disabled:opacity-75 cursor-pointer"
            >
              <div
                className="absolute inset-y-0 left-0 bg-primary/10 transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
              <div className="relative flex items-center justify-between gap-2">
                <span className="font-medium flex items-center gap-1.5">
                  {votingId === opt.id && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-primary animate-pulse" />
                  )}
                  {opt.label}
                </span>
                <span className="text-xs text-foreground-secondary font-medium shrink-0">
                  {pct}% ({opt.votes_count})
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-[11px] text-foreground-secondary pt-1">
        <span>{totalVotes} total vote(s)</span>
        {poll.expires_at && (
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {isExpired ? "Ended" : `Ends ${new Date(poll.expires_at).toLocaleDateString()}`}
          </span>
        )}
      </div>
    </div>
  );
}
