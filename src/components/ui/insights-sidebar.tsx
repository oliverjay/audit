"use client";

import { useEffect, useRef } from "react";
import { ThumbsUp } from "lucide-react";
import type { AuditResult } from "@/lib/config";
import type { ChapterRating } from "@/hooks/use-action-plan";

interface InsightsSidebarProps {
  personaName: string;
  personaTitle: string;
  personaAvatar: string;
  /** null while the audit is still being generated (renders a skeleton). */
  audit: AuditResult | null;
  loadingText?: string;
  activeChapter: number;
  onSelect: (index: number) => void;
  ratings: Record<number, ChapterRating>;
  onToggleApproved: (index: number) => void;
  // ── Optional voiceover ──
  chapterHasAudio: (index: number) => boolean;
  voiceFailed: boolean;
  isPlaying: boolean;
  isWalkthrough: boolean;
  playbackRate: number;
  onPlayChapter: (index: number) => void;
  onPlayWalkthrough: () => void;
  onCycleSpeed: () => void;
}

function scoreClasses(score: number) {
  if (score >= 70) return "bg-emerald-500/15 text-emerald-400 ring-emerald-500/25";
  if (score >= 40) return "bg-amber-500/15 text-amber-400 ring-amber-500/25";
  return "bg-red-500/15 text-red-400 ring-red-500/25";
}

function PlayIcon({ size = 10 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="currentColor" className="ml-px">
      <path d="M4 2v10l8-5-8-5Z" />
    </svg>
  );
}

function PauseIcon({ size = 10 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="currentColor">
      <rect x="3" y="2" width="2.5" height="10" rx="0.75" />
      <rect x="8.5" y="2" width="2.5" height="10" rx="0.75" />
    </svg>
  );
}

export function InsightsSidebar({
  personaName,
  personaTitle,
  personaAvatar,
  audit,
  loadingText,
  activeChapter,
  onSelect,
  ratings,
  onToggleApproved,
  chapterHasAudio,
  voiceFailed,
  isPlaying,
  isWalkthrough,
  playbackRate,
  onPlayChapter,
  onPlayWalkthrough,
  onCycleSpeed,
}: InsightsSidebarProps) {
  const activeRef = useRef<HTMLLIElement>(null);

  // Keep the selected insight in view (keyboard nav, walkthrough auto-advance)
  useEffect(() => {
    activeRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [activeChapter]);

  const chapters = audit?.chapters ?? [];
  const walkthroughPlaying = isPlaying && isWalkthrough;

  return (
    <aside className="flex h-[52dvh] min-h-0 shrink-0 flex-col border-t border-white/[0.06] bg-neutral-950 lg:h-auto lg:w-[380px] lg:border-l lg:border-t-0 xl:w-[420px]">
      {/* ── Header: persona, score, summary, optional voiceover ── */}
      <div className="shrink-0 border-b border-white/[0.06] px-4 pb-3.5 pt-3.5 sm:px-5">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full ring-1 ring-white/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={personaAvatar} alt={personaName} className="h-full w-full object-cover" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold leading-tight text-white">{personaName}</p>
            <p className="text-[11px] leading-tight text-white/40">{personaTitle}</p>
          </div>
          {audit ? (
            <div
              className={`flex shrink-0 items-baseline gap-0.5 rounded-full px-2.5 py-1 ring-1 ${scoreClasses(audit.overallScore)}`}
              title="Overall score"
            >
              <span className="text-[15px] font-bold tabular-nums leading-none">{audit.overallScore}</span>
              <span className="text-[10px] font-medium opacity-60">/100</span>
            </div>
          ) : (
            <div className="h-6 w-14 shrink-0 animate-pulse rounded-full bg-white/[0.06]" />
          )}
        </div>

        {audit ? (
          <p className="mt-3 line-clamp-2 text-[12px] leading-relaxed text-white/55 sm:line-clamp-3 lg:line-clamp-none">
            {audit.summary}
          </p>
        ) : (
          <div className="mt-3 space-y-1.5">
            <div className="h-2.5 w-full animate-pulse rounded bg-white/[0.06]" />
            <div className="h-2.5 w-4/5 animate-pulse rounded bg-white/[0.06]" />
            {loadingText && <p className="pt-1.5 text-[11px] text-white/35">{loadingText}</p>}
          </div>
        )}
      </div>

      {/* ── Improvements list ── */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-2 sm:px-3">
        {audit && (
          <div className="sticky top-0 z-10 -mx-2 flex items-center gap-1.5 bg-neutral-950/95 px-4 pb-1.5 pt-2.5 backdrop-blur-sm sm:-mx-3 sm:px-5">
            <p className="flex-1 text-[10px] font-semibold uppercase tracking-wider text-white/30">
              {chapters.length} improvements
            </p>
            {voiceFailed ? (
              <p className="text-[10px] text-white/25">Voiceover unavailable</p>
            ) : (
              chapters.length > 0 && (
                <>
                  {isPlaying && (
                    <button
                      onClick={onCycleSpeed}
                      className="flex h-6 cursor-pointer items-center rounded-full px-1.5 text-[10px] font-bold tabular-nums text-white/40 transition-colors hover:bg-white/[0.06] hover:text-white/70"
                      title="Playback speed"
                    >
                      {playbackRate}x
                    </button>
                  )}
                  <button
                    onClick={onPlayWalkthrough}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-all active:scale-[0.97] ${
                      walkthroughPlaying
                        ? "bg-orange-500/15 text-orange-300 ring-1 ring-orange-500/30 hover:bg-orange-500/20"
                        : "bg-white/[0.06] text-white/60 hover:bg-white/[0.1] hover:text-white"
                    }`}
                    title={walkthroughPlaying ? "Pause (space)" : `Listen to ${personaName} talk through each improvement (space)`}
                  >
                    {walkthroughPlaying ? <PauseIcon size={9} /> : <PlayIcon size={9} />}
                    {walkthroughPlaying ? "Pause" : "Listen to all"}
                  </button>
                </>
              )
            )}
          </div>
        )}
        <ol className="flex flex-col gap-1">
          {audit
            ? chapters.map((chapter, i) => {
                const isActive = i === activeChapter;
                const isApproved = ratings[i]?.status === "approved";
                const thisPlaying = isActive && isPlaying;
                const hasAudio = chapterHasAudio(i);
                return (
                  <li key={i} ref={isActive ? activeRef : undefined} className="scroll-mt-11 scroll-mb-2">
                    <div
                      role="button"
                      tabIndex={0}
                      aria-current={isActive ? "true" : undefined}
                      onClick={() => onSelect(i)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          onSelect(i);
                        }
                      }}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl px-3 py-3 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-orange-500/50 ${
                        isActive ? "bg-white/[0.06] ring-1 ring-white/[0.08]" : "hover:bg-white/[0.03]"
                      }`}
                    >
                      <span
                        className={`mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold tabular-nums ${
                          isActive
                            ? "bg-orange-500 text-white"
                            : isApproved
                              ? "bg-emerald-500/20 text-emerald-400"
                              : "bg-white/[0.08] text-white/50"
                        }`}
                      >
                        {i + 1}
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className={`text-[13px] font-semibold leading-snug ${isActive ? "text-white" : "text-white/80"}`}>
                          {chapter.title}
                        </p>
                        <p className={`mt-1 text-[12px] leading-relaxed ${isActive ? "text-white/65" : "text-white/45"}`}>
                          {chapter.summary}
                        </p>
                        {chapter.learnUrl && (
                          <a
                            href={chapter.learnUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="mt-1.5 inline-flex items-center gap-1 text-[10px] text-orange-400/60 transition-colors hover:text-orange-400"
                          >
                            <svg width="9" height="9" viewBox="0 0 16 16" fill="none" className="shrink-0">
                              <path d="M6 3H3v10h10v-3M9 2h5v5M14 2L7 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            {chapter.learnLabel || "Learn more"}
                          </a>
                        )}
                      </div>

                      <div className="flex shrink-0 flex-col items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        {!voiceFailed && (
                          <button
                            onClick={() => onPlayChapter(i)}
                            className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-all ${
                              thisPlaying
                                ? "bg-orange-500 text-white"
                                : hasAudio
                                  ? "bg-white/[0.06] text-white/45 hover:bg-white/[0.12] hover:text-white"
                                  : "bg-white/[0.03] text-white/20 hover:text-white/40"
                            }`}
                            title={thisPlaying ? "Pause voiceover" : hasAudio ? "Play voiceover" : "Voiceover still loading — it will play when ready"}
                            aria-label={thisPlaying ? `Pause voiceover for insight ${i + 1}` : `Play voiceover for insight ${i + 1}`}
                          >
                            {thisPlaying ? <PauseIcon /> : <PlayIcon />}
                          </button>
                        )}
                        <button
                          onClick={() => onToggleApproved(i)}
                          className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-all ${
                            isApproved
                              ? "bg-emerald-500 text-white"
                              : "bg-white/[0.03] text-white/25 hover:bg-emerald-500/15 hover:text-emerald-400"
                          }`}
                          title={isApproved ? "Remove from plan" : "Add to plan"}
                          aria-label={isApproved ? `Remove insight ${i + 1} from plan` : `Add insight ${i + 1} to plan`}
                        >
                          <ThumbsUp size={12} fill={isApproved ? "currentColor" : "none"} />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })
            : Array.from({ length: 5 }).map((_, i) => (
                <li key={i} className="flex gap-3 px-3 py-3">
                  <div className="h-5 w-5 shrink-0 animate-pulse rounded-full bg-white/[0.06]" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-3/5 animate-pulse rounded bg-white/[0.07]" />
                    <div className="h-2.5 w-full animate-pulse rounded bg-white/[0.04]" />
                    <div className="h-2.5 w-4/5 animate-pulse rounded bg-white/[0.04]" />
                  </div>
                </li>
              ))}
        </ol>
      </div>
    </aside>
  );
}
