"use client";

import React, { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  GraduationCap,
  Layers,
  MessageSquare,
  BookOpen,
  Calendar,
  Users,
  ArrowRight,
  ArrowLeft,
  X,
  CheckCircle2,
  Sparkles,
  MousePointer2,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface TourTarget {
  label: string;
  selector: string;
}

interface TourStep {
  id: string;
  title: string;
  description: string;
  actions: string[];
  targets: TourTarget[];
  href: (userId: string) => string;
  icon: React.ComponentType<{ className?: string }>;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: "academic-config",
    title: "1. Academic Configuration",
    description: "Set up your academic profile so the platform adapts to your programme:",
    actions: [
      "Choose your Academic Year (e.g. 2026-2027).",
      "Search and select your Filière(s) / Programme(s).",
      "Click your Semesters (S1–S6) and hit Save Configuration.",
    ],
    targets: [
      { label: "Search & select your Filière", selector: "input[placeholder*='filière' i], input[placeholder*='Search' i]" },
      { label: "Click to select your Semesters (S1–S6)", selector: "button:has-text('S1'), button" },
      { label: "Save your Academic Configuration", selector: "button:has-text('Save')" },
    ],
    href: (userId) => `/profile/${userId}`,
    icon: GraduationCap,
  },
  {
    id: "modules",
    title: "2. Module Management & Notes",
    description: "Customize your modules and track your grades/notes:",
    actions: [
      "Select & add modules for each semester (including retake modules).",
      "Update module status: Enrolled, Passed, or Retake.",
      "Enter & update your module notes/grades (0–20) to track your progress alongside official results.",
    ],
    targets: [
      { label: "Select or filter your modules", selector: "select, input[type='search'], input[placeholder*='module' i]" },
      { label: "Enter your module note / grade (0–20)", selector: "input[type='number'], input[placeholder*='grade' i], input[placeholder*='note' i]" },
      { label: "Save module changes", selector: "button:has-text('Save'), button:has-text('Add')" },
    ],
    href: () => "/library/modules",
    icon: Layers,
  },
  {
    id: "community",
    title: "3. Academic Community",
    description: "Collaborate with FS Meknès students:",
    actions: [
      "Create a Post or Poll to ask questions or gather opinions.",
      "Like, Dislike, Save (bookmark), Share, or Report posts.",
      "Filter by subject or press '/' to search discussions.",
    ],
    targets: [
      { label: "Create a new Post or Poll", selector: "button:has-text('New'), button:has-text('Post'), button:has-text('Ask')" },
      { label: "Like or Dislike a post", selector: "button[aria-label='Like post']" },
      { label: "Save (bookmark) or Report a post", selector: "button[aria-label='Bookmark post']" },
    ],
    href: () => "/community",
    icon: MessageSquare,
  },
  {
    id: "library",
    title: "4. Academic Library",
    description: "Access and share study materials:",
    actions: [
      "Filter by Filière, Category (Course, TD, Exam), or My Modules.",
      "Click Upload Resource to share PDFs or external links (Drive, YouTube).",
    ],
    targets: [
      { label: "Filter by Filière or Category", selector: "select" },
      { label: "Upload a PDF or External Link", selector: "button:has-text('Upload'), button:has-text('Share')" },
    ],
    href: () => "/library",
    icon: BookOpen,
  },
  {
    id: "timetables",
    title: "5. Timetables & Calendar",
    description: "Stay on top of your schedule:",
    actions: [
      "View your weekly timetable and room/amphitheater locations.",
      "Check Academic Calendar dates for exams, holidays, and deadlines.",
    ],
    targets: [
      { label: "Filter or switch your timetable view", selector: "select, button" },
    ],
    href: () => "/timetables",
    icon: Calendar,
  },
  {
    id: "clubs",
    title: "6. Campus Clubs",
    description: "Get involved in campus life:",
    actions: [
      "Browse student clubs at FS Meknès.",
      "Click Join Club to participate and chat with members.",
    ],
    targets: [
      { label: "Join or open a student club", selector: "button:has-text('Join'), a[href*='/clubs/']" },
    ],
    href: () => "/clubs",
    icon: Users,
  },
];

function findTargetElement(selectorList: string): HTMLElement | null {
  const parts = selectorList.split(",").map((s) => s.trim());
  for (const part of parts) {
    const hasTextMatch = part.match(/^([a-zA-Z0-9_-]+):has-text\(['"](.+?)['"]\)$/);
    if (hasTextMatch) {
      const [, tag, text] = hasTextMatch;
      const els = Array.from(document.querySelectorAll<HTMLElement>(tag));
      const found = els.find(
        (el) =>
          el.textContent?.toLowerCase().includes(text.toLowerCase()) &&
          el.offsetParent !== null
      );
      if (found) return found;
    } else {
      try {
        const el = document.querySelector<HTMLElement>(part);
        if (el && el.offsetParent !== null) return el;
      } catch {
        // Ignore invalid selector
      }
    }
  }
  return null;
}

export const TOUR_STORAGE_KEY = "fs_espace_tour_step";

export function startOnboardingTour(userId: string, router: ReturnType<typeof useRouter>) {
  try {
    localStorage.setItem(TOUR_STORAGE_KEY, "0");
  } catch {
    // Ignore storage errors
  }
  router.push(TOUR_STEPS[0].href(userId));
}

export function OnboardingTour({
  userId,
}: {
  userId?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [stepIndex, setStepIndex] = useState<number | null>(null);
  const [targetIndex, setTargetIndex] = useState(0);
  const [cursorPos, setCursorPos] = useState<{
    x: number;
    y: number;
    rect: { left: number; top: number; width: number; height: number } | null;
    label: string;
  } | null>(null);

  useEffect(() => {
    if (!userId) {
      setStepIndex(null);
      return;
    }
    try {
      const raw = localStorage.getItem(TOUR_STORAGE_KEY);
      if (raw !== null) {
        const parsed = parseInt(raw, 10);
        if (!Number.isNaN(parsed) && parsed >= 0 && parsed < TOUR_STEPS.length) {
          setStepIndex(parsed);
          return;
        }
      }
    } catch {
      // Ignore storage errors
    }
    setStepIndex(null);
  }, [userId, pathname]);

  useEffect(() => {
    setTargetIndex(0);
  }, [stepIndex, pathname]);

  useEffect(() => {
    if (stepIndex === null) {
      setCursorPos(null);
      return;
    }
    const step = TOUR_STEPS[stepIndex];
    if (!step.targets.length) return;

    const updateCursor = () => {
      const target = step.targets[targetIndex % step.targets.length];
      const el = findTargetElement(target.selector);
      if (el) {
        const rect = el.getBoundingClientRect();
        setCursorPos({
          x: Math.min(window.innerWidth - 40, Math.max(16, rect.left + rect.width / 2)),
          y: Math.min(window.innerHeight - 40, Math.max(16, rect.top + rect.height / 2)),
          rect: {
            left: rect.left - 4,
            top: rect.top - 4,
            width: rect.width + 8,
            height: rect.height + 8,
          },
          label: target.label,
        });
      } else {
        setCursorPos(null);
      }
    };

    const initialTimer = setTimeout(updateCursor, 450);
    const cycleTimer = setInterval(() => {
      setTargetIndex((i) => (i + 1) % step.targets.length);
    }, 2800);

    window.addEventListener("resize", updateCursor);
    window.addEventListener("scroll", updateCursor, true);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(cycleTimer);
      window.removeEventListener("resize", updateCursor);
      window.removeEventListener("scroll", updateCursor, true);
    };
  }, [stepIndex, targetIndex, pathname]);

  if (stepIndex === null || !userId) {
    return null;
  }

  const current = TOUR_STEPS[stepIndex];
  const Icon = current.icon;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  const goToStep = (nextIdx: number) => {
    try {
      localStorage.setItem(TOUR_STORAGE_KEY, String(nextIdx));
    } catch {
      // Ignore
    }
    setStepIndex(nextIdx);
    router.push(TOUR_STEPS[nextIdx].href(userId));
  };

  const finishTour = () => {
    try {
      localStorage.removeItem(TOUR_STORAGE_KEY);
      localStorage.setItem(`fs_espace_onboarding_done_${userId}`, "true");
    } catch {
      // Ignore
    }
    setStepIndex(null);
  };

  return (
    <>
      {/* Animated Cursor + Spotlight */}
      {cursorPos && (
        <div className="pointer-events-none fixed inset-0 z-40">
          {cursorPos.rect && (
            <div
              className="fixed rounded-xl border-2 border-primary ring-4 ring-primary/25 transition-all duration-700 ease-in-out"
              style={{
                left: cursorPos.rect.left,
                top: cursorPos.rect.top,
                width: cursorPos.rect.width,
                height: cursorPos.rect.height,
              }}
            />
          )}
          <div
            className="fixed flex items-start gap-1.5 transition-all duration-700 ease-in-out"
            style={{
              left: cursorPos.x,
              top: cursorPos.y,
            }}
          >
            <div className="relative">
              <span className="absolute -inset-1.5 rounded-full bg-primary/30 animate-ping" />
              <MousePointer2 className="relative h-6 w-6 text-primary fill-primary drop-shadow-md -rotate-12" />
            </div>
            <div className="mt-4 rounded-xl bg-primary text-primary-foreground px-3 py-1.5 text-xs font-semibold shadow-lg max-w-[220px]">
              {cursorPos.label}
            </div>
          </div>
        </div>
      )}

      <div className="fixed bottom-20 md:bottom-5 right-3 left-3 md:left-auto md:w-96 z-50 rounded-2xl border border-primary/40 bg-surface/95 backdrop-blur-md p-4 shadow-2xl space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
            <Icon className="h-4 w-4" />
          </div>
          <div>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-primary">
              <Sparkles className="h-3 w-3" />
              Guided Tour • {stepIndex + 1} / {TOUR_STEPS.length}
            </span>
            <h3 className="text-sm font-bold leading-tight">{current.title}</h3>
          </div>
        </div>
        <button
          type="button"
          onClick={finishTour}
          aria-label="Close tour"
          className="p-1 rounded-lg text-foreground-secondary hover:bg-surface-muted hover:text-foreground cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="text-xs text-foreground-secondary leading-relaxed">
        {current.description}
      </p>

      <ul className="space-y-1.5 rounded-xl bg-background/80 border border-border p-2.5">
        {current.actions.map((action, i) => (
          <li key={i} className="flex items-start gap-2 text-xs text-foreground">
            <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
            <span>{action}</span>
          </li>
        ))}
      </ul>

      {/* Progress dots */}
      <div className="flex items-center gap-1">
        {TOUR_STEPS.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            onClick={() => goToStep(idx)}
            aria-label={`Go to step ${idx + 1}`}
            className={`h-1.5 rounded-full transition-all cursor-pointer ${
              idx === stepIndex
                ? "w-6 bg-primary"
                : idx < stepIndex
                ? "w-2.5 bg-primary/50"
                : "w-2.5 bg-border"
            }`}
          />
        ))}
      </div>

      <div className="flex items-center justify-between gap-2 pt-1">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isFirst}
          onClick={() => goToStep(stepIndex - 1)}
          className="gap-1 h-8 text-xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </Button>

        {isLast ? (
          <Button
            type="button"
            size="sm"
            onClick={finishTour}
            className="gap-1 h-8 text-xs"
          >
            Finish Tour
            <CheckCircle2 className="h-3.5 w-3.5" />
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            onClick={() => goToStep(stepIndex + 1)}
            className="gap-1 h-8 text-xs"
          >
            Next Page
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
    </div>
    </>
  );
}
