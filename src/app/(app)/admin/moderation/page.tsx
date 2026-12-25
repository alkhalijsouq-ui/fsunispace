"use client";

import { useState, useEffect, useCallback } from "react";
import { ShieldAlert, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface EvaluationItem {
  id: string;
  target_type: string;
  author_id: string;
  content_snapshot: string;
  classification: string;
  confidence: number;
  decision: string;
  explanation: string;
  language_detected: string;
  review_decision: string | null;
  created_at: string;
  profiles?: { full_name: string; email: string } | null;
}

export default function AdminModerationPage() {
  const [items, setItems] = useState<EvaluationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState<string | null>(null);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    const { data } = await supabase
      .from("moderation_evaluations")
      .select(
        "id, target_type, author_id, content_snapshot, classification, confidence, decision, explanation, language_detected, review_decision, created_at, profiles!moderation_evaluations_author_id_fkey(full_name, email)"
      )
      .order("created_at", { ascending: false })
      .limit(50);
    setItems((data as unknown as EvaluationItem[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const handleReview = async (
    evaluationId: string,
    decision: "approved" | "rejected" | "violation_confirmed" | "dismissed",
    severity?: "minor" | "moderate" | "serious" | "critical"
  ) => {
    setActingId(evaluationId);
    await fetch("/api/admin/moderation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ evaluationId, decision, severity }),
    });
    setActingId(null);
    loadQueue();
  };

  const totalEvaluated = items.length;
  const approvedCount = items.filter((i) => i.decision === "approved").length;
  const promoCount = items.filter((i) => i.classification === "promotional").length;
  const offTopicCount = items.filter((i) => i.classification === "off_topic").length;
  const harmfulCount = items.filter((i) => i.classification === "harmful").length;
  const pendingCount = items.filter(
    (i) => i.decision !== "approved" && !i.review_decision
  ).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <ShieldAlert className="h-6 w-6 text-secondary" />
          Moderation &amp; Feed Protection
        </h1>
        <p className="text-sm text-foreground-secondary mt-1">
          Review flagged posts, academic relevance classifications, and Account Health
          enforcement.
        </p>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: "Evaluated", value: totalEvaluated },
          { label: "Approved", value: approvedCount },
          { label: "Pending Review", value: pendingCount },
          { label: "Promotional", value: promoCount },
          { label: "Off-topic", value: offTopicCount },
          { label: "Harmful", value: harmfulCount },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4">
              <p className="text-xs text-foreground-secondary">{s.label}</p>
              <p className="text-xl font-bold mt-1">{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Queue */}
      {loading ? (
        <div className="h-40 rounded-xl bg-surface-muted animate-pulse" />
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-foreground-secondary">
            No moderation evaluations recorded yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item.id}>
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-sm">
                      {item.profiles?.full_name ?? "Student"}
                    </span>
                    <Badge variant="outline" className="capitalize">
                      {item.classification.replace("_", " ")}
                    </Badge>
                    <Badge
                      variant={
                        item.decision === "approved"
                          ? "success"
                          : item.decision === "quarantined"
                            ? "danger"
                            : "warning"
                      }
                      className="capitalize"
                    >
                      {item.decision.replace("_", " ")}
                    </Badge>
                    <span className="text-foreground-secondary">
                      {Math.round(item.confidence * 100)}% conf • {item.language_detected}
                    </span>
                  </div>
                  <span className="text-xs text-foreground-secondary">
                    {new Date(item.created_at).toLocaleString()}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm bg-background p-3 rounded-lg border border-border whitespace-pre-wrap">
                  {item.content_snapshot}
                </p>
                <p className="text-xs text-foreground-secondary">
                  <strong>Reason:</strong> {item.explanation}
                </p>

                {item.review_decision ? (
                  <Badge variant="outline" className="capitalize">
                    Reviewed: {item.review_decision.replace("_", " ")}
                  </Badge>
                ) : (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={actingId === item.id}
                      onClick={() => handleReview(item.id, "dismissed")}
                      className="gap-1"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                      Dismiss
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={actingId === item.id}
                      onClick={() => handleReview(item.id, "violation_confirmed", "minor")}
                      className="gap-1"
                    >
                      <AlertTriangle className="h-3.5 w-3.5 text-warning" />
                      Confirm Minor (-5)
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      disabled={actingId === item.id}
                      onClick={() =>
                        handleReview(item.id, "violation_confirmed", "moderate")
                      }
                      className="gap-1"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Confirm Moderate (-15)
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
