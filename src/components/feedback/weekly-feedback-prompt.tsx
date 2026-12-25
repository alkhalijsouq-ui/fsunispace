"use client";

import { useState, useEffect } from "react";
import { MessageSquareHeart, Loader2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

const ONE_HOUR_SECONDS = 3600;
const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function WeeklyFeedbackPrompt({ userId }: { userId?: string }) {
  const [open, setOpen] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!userId) return;
    const submittedKey = `fs_feedback_submitted_${userId}`;
    if (localStorage.getItem(submittedKey) === "true") return;

    const secondsKey = `fs_active_seconds_${userId}`;
    const lastPromptKey = `fs_feedback_last_prompt_${userId}`;

    const interval = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      const current = Number(localStorage.getItem(secondsKey) ?? "0") + 10;
      localStorage.setItem(secondsKey, String(current));

      if (current >= ONE_HOUR_SECONDS) {
        const lastPrompt = Number(localStorage.getItem(lastPromptKey) ?? "0");
        if (Date.now() - lastPrompt >= ONE_WEEK_MS) {
          localStorage.setItem(lastPromptKey, String(Date.now()));
          setOpen(true);
        }
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [userId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedback.trim() || !userId) return;
    setSubmitting(true);
    const supabase = createClient();
    await supabase.from("support_tickets").insert({
      user_id: userId,
      subject: "Platform Feedback",
      category: "general",
      description: feedback.trim(),
      status: "open",
    });
    localStorage.setItem(`fs_feedback_submitted_${userId}`, "true");
    setSubmitting(false);
    setOpen(false);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold flex items-center gap-2">
            <MessageSquareHeart className="h-5 w-5 text-primary" />
            Share Your Feedback
          </h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="text-foreground-secondary hover:text-foreground cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="text-sm text-foreground-secondary">
          You&apos;ve spent over 1 hour on FS-ESPACE! How can we improve the platform
          for you?
        </p>
        <form onSubmit={handleSubmit} className="space-y-3">
          <textarea
            required
            rows={4}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Write your feedback or suggestions..."
            className="w-full rounded-xl border border-border bg-background p-3 text-sm"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Later
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin mr-1.5" />}
              Send Feedback
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
