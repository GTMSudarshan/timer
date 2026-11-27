import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Howl } from "howler";

import {
  playFocusEnd,
  playBreakEnd,
  playStart,
  playPause,
  playTick,
  unlockAudio,
  closeAudio,
  SOUND_PROFILES,
  previewAlertSound,
} from "./lib/audio.js";
import {
  isNotificationSupported,
  getNotificationPermission,
  requestNotificationPermission,
  sendTimerNotification,
} from "./lib/notifications.js";
import { storage } from "./lib/storage.js";
import { localDateKey, shiftDateKey, sessionDateKey } from "./lib/dates.js";
import { downloadCSV } from "./lib/csv.js";
import {
  parseYouTubeUrl,
  isValidYouTubeUrl,
  loadYouTubeIframeAPI,
} from "./lib/youtube.js";

// ── Constants ─────────────────────────────────────────────────────────────────
const DEFAULT_SUBJECTS = ["Physics", "Chemistry", "Math"];

export const THEMES = {
  amber: {
    id: "amber",
    name: "Studio Signal",
    badge: "TE-01",
    mode: "dark",
    color: "#ff5426",
    accent: { work: "#ff5426", short: "#00b4d8", long: "#8b5cf6" },
    vars: {
      "--app-bg": "#101114",
      "--app-surface": "#16171c",
      "--app-surface-elevated": "#1f2128",
      "--app-border": "#282a33",
      "--app-border-hover": "#3d404d",
      "--app-text-primary": "#f4f5f7",
      "--app-text-secondary": "#9aa1ad",
      "--app-text-muted": "#5e6470",
      "--app-accent": "#ff5426",
      "--app-accent-hover": "#ff6c45",
      "--app-accent-subtle": "rgba(255, 84, 38, 0.14)",
      "--app-accent-glow": "rgba(255, 84, 38, 0.25)",
      "--app-ring-track": "#1d1f26",
    },
  },
  emerald: {
    id: "emerald",
    name: "Nordic Spruce",
    badge: "NS-40",
    mode: "dark",
    color: "#10b981",
    accent: { work: "#10b981", short: "#38bdf8", long: "#818cf8" },
    vars: {
      "--app-bg": "#0c1311",
      "--app-surface": "#131d1a",
      "--app-surface-elevated": "#1a2723",
      "--app-border": "#23332e",
      "--app-border-hover": "#354d45",
      "--app-text-primary": "#ecfdf5",
      "--app-text-secondary": "#6ee7b7",
      "--app-text-muted": "#3b6d5c",
      "--app-accent": "#10b981",
      "--app-accent-hover": "#34d399",
      "--app-accent-subtle": "rgba(16, 185, 129, 0.14)",
      "--app-accent-glow": "rgba(16, 185, 129, 0.25)",
      "--app-ring-track": "#172320",
    },
  },
  cyberpunk: {
    id: "cyberpunk",
    name: "Tokyo Monolith",
    badge: "TM-99",
    mode: "dark",
    color: "#00e5ff",
    accent: { work: "#00e5ff", short: "#f43f5e", long: "#a855f7" },
    vars: {
      "--app-bg": "#090a0e",
      "--app-surface": "#101218",
      "--app-surface-elevated": "#181b24",
      "--app-border": "#222634",
      "--app-border-hover": "#33394d",
      "--app-text-primary": "#f0f4ff",
      "--app-text-secondary": "#8fa0c7",
      "--app-text-muted": "#49536e",
      "--app-accent": "#00e5ff",
      "--app-accent-hover": "#38edff",
      "--app-accent-subtle": "rgba(0, 229, 255, 0.14)",
      "--app-accent-glow": "rgba(0, 229, 255, 0.25)",
      "--app-ring-track": "#151821",
    },
  },
  rose: {
    id: "rose",
    name: "Braun Chalk",
    badge: "ET-66",
    mode: "light",
    color: "#e63946",
    accent: { work: "#e63946", short: "#0284c7", long: "#4338ca" },
    vars: {
      "--app-bg": "#eaebef",
      "--app-surface": "#f5f6f8",
      "--app-surface-elevated": "#ffffff",
      "--app-border": "#d2d6dc",
      "--app-border-hover": "#9ca3af",
      "--app-text-primary": "#111827",
      "--app-text-secondary": "#4b5563",
      "--app-text-muted": "#9ca3af",
      "--app-accent": "#e63946",
      "--app-accent-hover": "#d90429",
      "--app-accent-subtle": "rgba(230, 57, 70, 0.12)",
      "--app-accent-glow": "rgba(230, 57, 70, 0.2)",
      "--app-ring-track": "#e0e3e8",
    },
  },
  indigo: {
    id: "indigo",
    name: "Cobalt Audio",
    badge: "CB-88",
    mode: "dark",
    color: "#3b82f6",
    accent: { work: "#3b82f6", short: "#14b8a6", long: "#fbbf24" },
    vars: {
      "--app-bg": "#0c101c",
      "--app-surface": "#131929",
      "--app-surface-elevated": "#1a2238",
      "--app-border": "#24304e",
      "--app-border-hover": "#384a78",
      "--app-text-primary": "#f0f4ff",
      "--app-text-secondary": "#93b4ff",
      "--app-text-muted": "#475d94",
      "--app-accent": "#3b82f6",
      "--app-accent-hover": "#60a5fa",
      "--app-accent-subtle": "rgba(59, 130, 246, 0.14)",
      "--app-accent-glow": "rgba(59, 130, 246, 0.25)",
      "--app-ring-track": "#172033",
    },
  },
};

const DEFAULT_SETTINGS = {
  workDuration: 25,
  shortBreak: 5,
  longBreak: 15,
  customSubjects: [],
  tickSound: false,
  autoStart: false,
  autoPlayMusic: false,
  musicSource: "local", // "local" or "youtube"
  youtubeUrl: "https://www.youtube.com/watch?v=jfKfPfyJRdk", // Default Lofi Girl
  musicVolume: 0.5,
  lastTrackId: "none",
  focusTasks: [
    { id: 1, text: "", completed: false },
  ],
  theme: "amber",
  alertSound: "chime",
  notificationsEnabled: false,
};

const freshSettings = () => ({
  ...DEFAULT_SETTINGS,
  customSubjects: [],
  focusTasks: DEFAULT_SETTINGS.focusTasks.map((task) => ({ ...task })),
});

const MODES = {
  work: { label: "Focus", key: "workDuration" },
  short: { label: "Short Break", key: "shortBreak" },
  long: { label: "Long Break", key: "longBreak" },
};

const ACCENT = { work: "#e8c547", short: "#5bbfb5", long: "#8b8fe8" };
const AMBIANCE = {
  work: { bg: "#080808", glowBlur: 3, glowOp: 0.12, breathe: false },
  short: {
    bg: "#07090a",
    glowBlur: 8,
    glowOp: 0.22,
    breathe: true,
    bspeed: "4s",
  },
  long: {
    bg: "#07080c",
    glowBlur: 14,
    glowOp: 0.32,
    breathe: true,
    bspeed: "7s",
  },
};

// Subject accent dot colors (cycles for custom subjects)
const SUBJECT_DOTS = [
  "#e8c547",
  "#5bbfb5",
  "#8b8fe8",
  "#e87d5b",
  "#7be89a",
  "#e85b9a",
];

const AMBIANCE_TRACKS = [
  { id: "none", name: "None", artist: "", url: "" },
  {
    id: "lofi",
    name: "Lo-Fi Beat",
    artist: "SoundHelix",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
  },
  {
    id: "rain",
    name: "Rain",
    artist: "Mixkit Nature",
    url: "https://assets.mixkit.co/active_storage/sfx/2358/2358-preview.mp3",
  },
  {
    id: "forest",
    name: "Forest",
    artist: "Mixkit Nature",
    url: "https://assets.mixkit.co/active_storage/sfx/1234/1234-preview.mp3",
  },
  {
    id: "noise",
    name: "Deep Noise",
    artist: "Mixkit Tones",
    url: "https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3",
  },
];

const QUOTES = [
  { text: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
  { text: "Your time is limited, so don't waste it living someone else's life.", author: "Steve Jobs" },
  { text: "It does not matter how slowly you go as long as you do not stop.", author: "Confucius" },
  { text: "Focus on being productive instead of busy.", author: "Tim Ferriss" },
  { text: "Efficiency is doing things right; effectiveness is doing the right things.", author: "Peter Drucker" },
  { text: "Don't count the days, make the days count.", author: "Muhammad Ali" },
  { text: "The future depends on what you do today.", author: "Mahatma Gandhi" },
  { text: "Action is the foundational key to all success.", author: "Pablo Picasso" },
  { text: "Deep work is the ability to focus without distraction.", author: "Cal Newport" },
  { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
];

// ── Mini Music Player (used in Stats tab) ────────────────────────────────────
function MiniMusicPlayer({
  accent,
  isYt,
  isMusicPlaying,
  trackTitle,
  trackArtist,
  currentTimeSec,
  durationSec,
  musicVolume,
  toggleMusic,
  seekMusic,
  setMusicVolume,
  fmtTime,
  isLoading,
  ytNextTrack,
  ytPrevTrack,
}) {
  return (
    <div
      className="mini-music-player"
      style={{
        position: "fixed",
        bottom: 16,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 50,
        display: "flex",
        alignItems: "center",
        gap: 10,
        background: "#0d0d0dee",
        border: "1px solid #1e1e1e",
        borderRadius: 40,
        padding: "6px 16px 6px 8px",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        maxWidth: "92vw",
        minWidth: 280,
        boxShadow: "0 4px 24px rgba(0,0,0,0.5)",
        animation: "fadeUp 0.3s ease",
      }}
    >
      {/* Play/Pause */}
      <button
        className="mp-play-btn"
        onClick={toggleMusic}
        style={{
          width: 30,
          height: 30,
          minWidth: 30,
          background: "#161616",
          border: "1px solid " + (isMusicPlaying ? accent + "44" : "#262626"),
          borderRadius: "50%",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: isMusicPlaying ? accent : "#555",
          transition: "all 0.2s",
          flexShrink: 0,
        }}
        aria-label={isMusicPlaying ? "Pause" : "Play"}
      >
        {isLoading ? (
          <svg
            width="11"
            height="11"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#333"
            strokeWidth="2"
            style={{ animation: "breathe 1.2s ease-in-out infinite" }}
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M12 6v6l4 2" />
          </svg>
        ) : isMusicPlaying ? (
          <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
            <rect x="6" y="4" width="4" height="16" rx="1" />
            <rect x="14" y="4" width="4" height="16" rx="1" />
          </svg>
        ) : (
          <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
            <polygon points="6 3 20 12 6 21 6 3" />
          </svg>
        )}
      </button>

      {isYt && (
        <>
          <button
            className="mp-ctrl-btn"
            onClick={ytPrevTrack}
            aria-label="Previous track"
            title="Previous track"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
              <path d="M6 5h2v14H6zm3 7 9-7v14z" />
            </svg>
          </button>
          <button
            className="mp-ctrl-btn"
            onClick={ytNextTrack}
            aria-label="Next track"
            title="Next track"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
              <path d="M16 5h2v14h-2zM6 5l9 7-9 7z" />
            </svg>
          </button>
        </>
      )}

      {/* Equalizer bars or music icon */}
      {isMusicPlaying ? (
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            gap: 1.5,
            height: 12,
            flexShrink: 0,
          }}
        >
          {[8, 12, 6].map((h, i) => (
            <div
              key={i}
              style={{
                width: 1.5,
                background: accent,
                borderRadius: 1,
                height: h,
                animation: `pulse-dot 0.6s ease ${i * 0.2}s infinite`,
              }}
            />
          ))}
        </div>
      ) : null}

      {/* Track info */}
      <div
        style={{
          flex: 1,
          overflow: "hidden",
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
          gap: 1,
        }}
      >
        <span
          style={{
            fontSize: 10,
            fontWeight: 600,
            color: "#888",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            letterSpacing: "0.02em",
          }}
        >
          {trackTitle}
        </span>
        <span
          style={{
            fontSize: 8,
            color: "#2e2e2e",
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {trackArtist || (isMusicPlaying ? "Now playing" : "Paused")}
        </span>
      </div>

      {/* Progress bar (compact) */}
      <div
        style={{
          width: 50,
          height: 3,
          background: "#1a1a1a",
          borderRadius: 2,
          cursor: "pointer",
          position: "relative",
          flexShrink: 0,
        }}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          seekMusic(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)));
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            height: "100%",
            borderRadius: 2,
            background: accent,
            width:
              durationSec > 0
                ? `${(currentTimeSec / durationSec) * 100}%`
                : "0%",
            transition: "width 0.9s linear",
          }}
        />
      </div>

      {/* Time */}
      <span
        style={{
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: 8,
          color: "#333",
          flexShrink: 0,
          minWidth: 24,
        }}
      >
        {fmtTime(currentTimeSec)}
      </span>

      {/* Volume mini */}
      <input
        type="range"
        min="0"
        max="1"
        step="0.01"
        className="volume-slider"
        value={musicVolume}
        onChange={(e) => setMusicVolume(parseFloat(e.target.value))}
        style={{ width: 36, flexShrink: 0 }}
        aria-label="Volume"
      />
    </div>
  );
}

// ── Stats Dashboard ──────────────────────────────────────────────────────────
function StatsDashboard({
  history,
  allSubjects,
  subjectDot,
  onClearAllData,
  onClearToday,
  onExportAll,
}) {
  const [range, setRange] = useState("year");
  const [selectedDay, setSelectedDay] = useState(null);

  const stats = useMemo(() => {
    const safeHistory = (history || []).filter(
      (s) => s && typeof s.completedAt === "string" && sessionDateKey(s) && s.subject,
    );
    const workSessions = safeHistory.filter((s) => s.type === "work");

    // One pass instead of re-filtering the whole history for every day/subject.
    const byDate = new Map();
    const subjectMinutes = {};
    workSessions.forEach((session) => {
      const key = sessionDateKey(session);
      const minutes = parseFloat(session.duration) || 0;
      const bucket = byDate.get(key) || { count: 0, mins: 0 };
      bucket.count += 1;
      bucket.mins += minutes;
      byDate.set(key, bucket);
      subjectMinutes[session.subject] =
        (subjectMinutes[session.subject] || 0) + minutes;
    });

    const today = localDateKey();
    const todaySessions = workSessions.filter(
      (session) => sessionDateKey(session) === today,
    );
    const todayMins = byDate.get(today)?.mins || 0;
    const totalMins = workSessions.reduce(
      (sum, session) => sum + (parseFloat(session.duration) || 0),
      0,
    );

    const breakdownNames = [...new Set([...allSubjects, ...Object.keys(subjectMinutes)])];
    const breakdownAll = breakdownNames.map((name) => ({
      name,
      value: subjectMinutes[name] || 0,
      color: subjectDot(name),
    }));
    const withTime = breakdownAll.filter((entry) => entry.value > 0);
    const breakdown = withTime.length ? withTime : breakdownAll;

    const days = range === "week" ? 7 : range === "month" ? 31 : 365;
    const activity = [];
    for (let index = 0; index < days; index++) {
      const date = new Date();
      date.setDate(date.getDate() - (days - 1 - index));
      const key = localDateKey(date);
      activity.push({ date: key, count: byDate.get(key)?.count || 0 });
    }

    let peakDayDate = null;
    let peakSessionsInADay = 0;
    byDate.forEach((bucket, date) => {
      if (bucket.count > peakSessionsInADay) {
        peakSessionsInADay = bucket.count;
        peakDayDate = date;
      }
    });
    const peakDayMins = peakDayDate ? byDate.get(peakDayDate).mins : 0;

    const workDaySet = new Set(byDate.keys());
    const uniqueDays = workDaySet.size;
    const avgSessions = uniqueDays
      ? (workSessions.length / uniqueDays).toFixed(1)
      : 0;

    const sortedWorkDays = [...workDaySet].sort();
    let longestStreak = 0;
    let currentRun = 0;
    sortedWorkDays.forEach((day, index) => {
      currentRun =
        index > 0 && shiftDateKey(sortedWorkDays[index - 1], 1) === day
          ? currentRun + 1
          : 1;
      longestStreak = Math.max(longestStreak, currentRun);
    });

    const yesterday = shiftDateKey(today, -1);
    let cursor = workDaySet.has(today)
      ? today
      : workDaySet.has(yesterday)
        ? yesterday
        : null;
    let currentStreak = 0;
    while (cursor && workDaySet.has(cursor)) {
      currentStreak += 1;
      cursor = shiftDateKey(cursor, -1);
    }

    const windowDays = 21;
    let activeDays = 0;
    for (let index = 0; index < windowDays; index++) {
      if (byDate.has(shiftDateKey(today, -index))) activeDays += 1;
    }
    const consistencyScore = Math.round((activeDays / windowDays) * 100);
    let consistencyLabel = "Getting started";
    if (consistencyScore >= 80) consistencyLabel = "Ultra consistent";
    else if (consistencyScore >= 60) consistencyLabel = "Very steady";
    else if (consistencyScore >= 40) consistencyLabel = "Finding rhythm";

    const weekSubjectMap = {};
    const monthSubjectMap = {};
    const noonToday = new Date(`${today}T12:00:00`).getTime();
    workSessions.forEach((session) => {
      const key = sessionDateKey(session);
      const minutes = parseFloat(session.duration) || 0;
      const dayIndex = Math.round(
        (noonToday - new Date(`${key}T12:00:00`).getTime()) / 86400000,
      );
      if (dayIndex >= 0 && dayIndex < 7) {
        weekSubjectMap[session.subject] =
          (weekSubjectMap[session.subject] || 0) + minutes;
      }
      if (dayIndex >= 0 && dayIndex < 30) {
        monthSubjectMap[session.subject] =
          (monthSubjectMap[session.subject] || 0) + minutes;
      }
    });

    const weekSubjects = allSubjects.map((name) => ({
      name,
      value: weekSubjectMap[name] || 0,
      color: subjectDot(name),
    }));
    const monthSubjects = allSubjects.map((name) => ({
      name,
      value: monthSubjectMap[name] || 0,
      color: subjectDot(name),
    }));

    return {
      todaySessions,
      todayMins,
      totalMins,
      breakdown,
      activity,
      peakSessionsInADay,
      peakDayMins,
      avgSessions,
      currentStreak,
      longestStreak,
      consistencyScore,
      consistencyWindowDays: windowDays,
      consistencyLabel,
      weekSubjects,
      monthSubjects,
    };
  }, [history, allSubjects, subjectDot, range]);

  const exportCSV = () => {
    if (onExportAll) onExportAll();
    else downloadCSV(history, `study-history-${localDateKey()}.csv`);
  };

  return (
    <div
      className="fade-up"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 24,
        width: "100%",
        paddingBottom: 80,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: -8,
          gap: 12,
        }}
      >
        <span
          style={{
            fontSize: 10,
            color: "var(--app-text-muted)",
            fontWeight: 700,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
          }}
        >
          Overview
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {onClearToday && (
            <button
              className="btn-stats-tab"
              onClick={onClearToday}
              style={{ fontSize: 9, letterSpacing: "0.1em" }}
            >
              Clear Today
            </button>
          )}
          {onClearAllData && (
            <button
              className="btn-stats-tab"
              onClick={onClearAllData}
              style={{ fontSize: 9, letterSpacing: "0.1em" }}
            >
              Clear All
            </button>
          )}
          <button
            className="btn-stats-tab"
            onClick={exportCSV}
            style={{ fontSize: 9, letterSpacing: "0.1em" }}
          >
            Export CSV
          </button>
        </div>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
          gap: 16,
        }}
      >
        <div className="stats-card">
          <span className="stats-title">Today</span>
          <span className="stats-value">{stats.todaySessions.length}</span>
          <span className="stats-label">Sessions</span>
        </div>
        <div className="stats-card">
          <span className="stats-title">Today's Time</span>
          <span className="stats-value">
            {Math.floor(stats.todayMins / 60)}h{" "}
            {Math.round(stats.todayMins % 60)}m
          </span>
          <span className="stats-label">Focused today</span>
        </div>
        <div className="stats-card">
          <span className="stats-title">Total Time</span>
          <span className="stats-value">
            {Math.floor(stats.totalMins / 60)}h{" "}
            {Math.round(stats.totalMins % 60)}m
          </span>
          <span className="stats-label">Focused all-time</span>
        </div>
        <div className="stats-card">
          <span className="stats-title">Average</span>
          <span className="stats-value">{stats.avgSessions}</span>
          <span className="stats-label">Sessions / Day</span>
        </div>
        <div className="stats-card">
          <span className="stats-title">Current Streak</span>
          <span className="stats-value">{stats.currentStreak}</span>
          <span className="stats-label">Days in a row</span>
        </div>
        <div className="stats-card">
          <span className="stats-title">Best Streak</span>
          <span className="stats-value">{stats.longestStreak}</span>
          <span className="stats-label">Longest run</span>
        </div>
        <div className="stats-card">
          <span className="stats-title">Consistency</span>
          <span className="stats-value">
            {stats.consistencyScore}
            <span
              style={{
                fontSize: 12,
                marginLeft: 2,
                color: "#555",
                fontWeight: 500,
              }}
            >
              /100
            </span>
          </span>
          <span className="stats-label">
            {stats.consistencyLabel} · last {stats.consistencyWindowDays} days
          </span>
        </div>
      </div>

      {/* Today's session list + recent subject summaries */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1.2fr) minmax(0, 1fr)",
          gap: 16,
          alignItems: "stretch",
        }}
      >
        <div className="stats-card">
          <span className="stats-title">Today's Sessions</span>
          {stats.todaySessions.length === 0 ? (
            <span className="stats-label" style={{ marginTop: 8 }}>
              No focus sessions logged today yet.
            </span>
          ) : (
            <div
              style={{
                marginTop: 10,
                display: "flex",
                flexDirection: "column",
                gap: 6,
                maxHeight: 200,
                overflowY: "auto",
              }}
            >
              {stats.todaySessions.map((s, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "6px 10px",
                    background: "var(--app-surface-elevated)",
                    borderRadius: 4,
                    border: "1px solid var(--app-border)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <span
                      style={{
                        width: 5,
                        height: 5,
                        borderRadius: "50%",
                        background: subjectDot(s.subject),
                        flexShrink: 0,
                        display: "inline-block",
                      }}
                    />
                    <span
                      style={{
                        fontSize: 11,
                        color: "var(--app-text-secondary)",
                        fontFamily: "var(--font-mono)",
                        letterSpacing: "0.05em",
                        textTransform: "uppercase",
                      }}
                    >
                      {s.subject}
                    </span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      gap: 12,
                      alignItems: "center",
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: 11,
                        color: "var(--app-text-primary)",
                      }}
                    >
                      {Math.round(parseFloat(s.duration) || 0)}m
                    </span>
                    <span
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: 9,
                        color: "var(--app-text-muted)",
                      }}
                    >
                      {new Date(s.completedAt).toLocaleTimeString("en-US", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="stats-card">
          <span className="stats-title">Subjects — Recent Focus</span>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 10,
              marginTop: 8,
            }}
          >
            {[
              {
                label: "Last 7 days",
                data: stats.weekSubjects,
              },
              {
                label: "Last 30 days",
                data: stats.monthSubjects,
              },
            ].map(({ label, data }) => {
              const nonZero = data.filter((s) => s.value > 0);
              const top = (nonZero.length ? nonZero : data)
                .slice()
                .sort((a, b) => b.value - a.value)
                .slice(0, 3);
              return (
                <div key={label}>
                  <div
                    style={{
                      fontSize: 10,
                      color: "var(--app-text-muted)",
                      textTransform: "uppercase",
                      letterSpacing: "0.08em",
                      marginBottom: 4,
                    }}
                  >
                    {label}
                  </div>
                  {top.length === 0 || top.every((t) => t.value === 0) ? (
                    <div
                      style={{
                        fontSize: 10,
                        color: "var(--app-text-muted)",
                      }}
                    >
                      No focus logged in this window.
                    </div>
                  ) : (
                    top.map((s) => (
                      <div
                        key={s.name}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "4px 0",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                          }}
                        >
                          <span
                            style={{
                              width: 5,
                              height: 5,
                              borderRadius: "50%",
                              background: s.color,
                              flexShrink: 0,
                              display: "inline-block",
                            }}
                          />
                          <span
                            style={{
                              fontSize: 10,
                              color: "var(--app-text-secondary)",
                              textTransform: "uppercase",
                              letterSpacing: "0.05em",
                            }}
                          >
                            {s.name}
                          </span>
                        </div>
                        <span
                          style={{
                            fontFamily: "var(--font-mono)",
                            fontSize: 10,
                            color: "var(--app-text-primary)",
                          }}
                        >
                          {Math.round(s.value)}m
                        </span>
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: 16,
        }}
      >
        <div className="stats-card" style={{ height: 320 }}>
          <span className="stats-title">Subject Breakdown (min)</span>
          <div
            style={{
              flex: 1,
              display: "flex",
              alignItems: "flex-end",
              gap: 12,
              padding: "20px 10px 10px",
              minHeight: 200,
              height: "100%",
            }}
          >
            {(() => {
              const maxVal = Math.max(
                ...stats.breakdown.map((x) => x.value),
                1,
              );
              return stats.breakdown.map((s, i) => {
                const hPct = (s.value / maxVal) * 100;
                return (
                  <div
                    key={i}
                    style={{
                      flex: 1,
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "flex-end",
                      alignItems: "center",
                      gap: 8,
                      height: "100%",
                    }}
                  >
                    <div
                      style={{
                        width: "100%",
                        height: `${hPct}%`,
                        minHeight: s.value > 0 ? 4 : 2,
                        background: s.value > 0 ? s.color : "var(--app-border)",
                        borderRadius: "4px 4px 0 0",
                        transition: "height 1s cubic-bezier(0.4, 0, 0.2, 1)",
                        position: "relative",
                      }}
                    >
                      {s.value > 0 && (
                        <div
                          style={{
                            position: "absolute",
                            top: -20,
                            left: "50%",
                            transform: "translateX(-50%)",
                            fontSize: 10,
                            color: "var(--app-text-muted)",
                            fontFamily: "var(--font-mono)",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {Math.round(s.value)}
                        </div>
                      )}
                    </div>
                    <span
                      style={{
                        fontSize: 9,
                        color: "var(--app-text-secondary)",
                        fontFamily: "var(--font-mono)",
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                        textAlign: "center",
                        width: "100%",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {s.name}
                    </span>
                  </div>
                );
              });
            })()}
          </div>
        </div>

        <div className="stats-card" style={{ justifyContent: "center" }}>
          <span className="stats-title">Productivity Peak</span>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 16,
              marginTop: 10,
            }}
          >
            <div className="peak-stat">
              <span className="stats-label" style={{ width: 100 }}>
                Peak Record
              </span>
              <span className="peak-hour">{stats.peakSessionsInADay}</span>
              <span className="peak-count">sessions / day</span>
            </div>
            <div className="peak-stat">
              <span className="stats-label" style={{ width: 100 }}>
                Peak Day
              </span>
              <span className="peak-hour">
                {Math.floor(stats.peakDayMins / 60)}h{" "}
                {Math.round(stats.peakDayMins % 60)}m
              </span>
              <span className="peak-count">Total focused</span>
            </div>
          </div>
        </div>
      </div>

      <div className="stats-card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 12,
            gap: 12,
            flexWrap: "wrap"
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span className="stats-title">Activity Timeline</span>
            <span
              style={{
                fontSize: 9,
                color: "var(--app-text-muted)",
                marginTop: 2,
                fontWeight: 500,
              }}
            >
              {range === "year"
                ? "Last 12 months"
                : range === "month"
                  ? `${new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" })} View`
                  : `Last 7 Days Activity`}
            </span>
          </div>
          <div style={{ display: "flex", gap: 4 }}>
            {["week", "month", "year"].map((r) => (
              <button
                key={r}
                className={`btn-stats-tab ${range === r ? "active" : ""}`}
                onClick={() => setRange(r)}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
        <div
          className="heatmap"
          style={{
            gridTemplateColumns:
              range === "week"
                ? "repeat(7, 1fr)"
                : range === "month"
                  ? "repeat(31, 1fr)"
                  : "repeat(53, 1fr)",
            marginTop: 10,
          }}
        >
          {stats.activity.map((d, i) => {
            let level = 0;
            if (d.count > 0) level = 1;
            if (d.count > 3) level = 2;
            if (d.count > 6) level = 3;
            if (d.count > 9) level = 4;
            return (
              <div
                key={i}
                className={`heatmap-cell level-${level}`}
                role="button"
                tabIndex={0}
                aria-label={`${d.date}: ${d.count} sessions`}
                title={`${d.date}: ${d.count} sessions`}
                onClick={() => setSelectedDay(d.date)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setSelectedDay(d.date);
                  }
                }}
                style={{ cursor: "pointer" }}
              />
            );
          })}
        </div>

        {selectedDay &&
          (() => {
            const daySessions = history.filter(
              (s) => sessionDateKey(s) === selectedDay && s.type === "work",
            );
            const dayMins = daySessions.reduce(
              (acc, s) => acc + (parseFloat(s.duration) || 0),
              0,
            );
            return (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background: "var(--app-surface)",
                  borderRadius: 8,
                  padding: "32px 40px",
                  zIndex: 5,
                  display: "flex",
                  flexDirection: "column",
                  gap: 24,
                  animation: "fadeUp 0.3s ease",
                  border: "1px solid var(--app-border)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <span className="stats-title" style={{ color: "var(--app-text-muted)", fontSize: 12, letterSpacing: "0.2em" }}>
                      DAY DETAILS
                    </span>
                    <span style={{ fontSize: 24, fontWeight: 800, color: "var(--app-text-primary)", fontFamily: "var(--font-mono)" }}>
                      {new Date(selectedDay).toLocaleDateString("en-US", { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                    </span>
                  </div>
                  <button
                    className="btn-icon"
                    onClick={() => setSelectedDay(null)}
                    style={{ color: "var(--app-text-muted)", background: "var(--app-surface-elevated)", padding: 10, borderRadius: "50%" }}
                  >
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </div>

                <div
                  style={{ display: "flex", gap: 48, padding: "20px 0", borderBottom: "1px solid var(--app-border)" }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <span style={{ fontSize: 32, fontWeight: 700, color: "var(--app-text-primary)", fontFamily: "var(--font-mono)" }}>
                      {daySessions.length}
                    </span>
                    <span className="stats-label" style={{ color: "var(--app-text-muted)", fontSize: 10 }}>SESSIONS COMPLETED</span>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                      <span style={{ fontSize: 32, fontWeight: 700, color: "var(--app-text-primary)", fontFamily: "var(--font-mono)" }}>
                        {Math.floor(dayMins / 60)}<span style={{ fontSize: 16, color: "var(--app-text-muted)", marginLeft: 2 }}>h</span>
                      </span>
                      <span style={{ fontSize: 32, fontWeight: 700, color: "var(--app-text-primary)", fontFamily: "var(--font-mono)" }}>
                        {Math.round(dayMins % 60)}<span style={{ fontSize: 16, color: "var(--app-text-muted)", marginLeft: 2 }}>m</span>
                      </span>
                    </div>
                    <span className="stats-label" style={{ color: "var(--app-text-muted)", fontSize: 10 }}>TOTAL FOCUS TIME</span>
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 12,
                    overflowY: "auto",
                    flex: 1,
                    paddingRight: 10,
                  }}
                  className="settings-drawer" // Reuse scrollbar styles
                >
                  {daySessions.length > 0 ? (
                    daySessions.map((s, i) => (
                      <div
                        key={i}
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: 12,
                          padding: 20,
                          background: "var(--app-surface-elevated)",
                          borderRadius: 12,
                          border: "1px solid var(--app-border)",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <span
                              style={{
                                width: 8,
                                height: 8,
                                borderRadius: "50%",
                                background: subjectDot(s.subject),
                              }}
                            />
                            <span style={{ fontSize: 14, fontWeight: 600, color: "var(--app-text-primary)", textTransform: "uppercase", letterSpacing: "0.05em", fontFamily: "var(--font-mono)" }}>
                              {s.subject}
                            </span>
                          </div>
                          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                            <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--app-text-secondary)" }}>
                              {Math.round(parseFloat(s.duration) || 0)} min
                            </span>
                            <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--app-text-muted)" }}>
                              {new Date(s.completedAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                            </span>
                          </div>
                        </div>

                        {s.tasks && s.tasks.filter(t => t.text.trim()).length > 0 && (
                          <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: "12px 16px", background: "var(--app-surface)", borderRadius: 8, border: "1px solid var(--app-border)" }}>
                            <span style={{ fontSize: 9, color: "var(--app-text-muted)", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase" }}>Tasks Logged</span>
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                              {/* Completed Tasks */}
                              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                <span style={{ fontSize: 8, color: "var(--app-accent)", fontWeight: 600 }}>COMPLETED</span>
                                {s.tasks.filter(t => t.completed && t.text.trim()).length > 0 ? (
                                  s.tasks.filter(t => t.completed && t.text.trim()).map((t, ti) => (
                                    <div key={ti} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                      <div style={{ width: 4, height: 4, borderRadius: "50%", background: "var(--app-accent)" }} />
                                      <span style={{ fontSize: 11, color: "var(--app-text-muted)", textDecoration: "line-through" }}>{t.text}</span>
                                    </div>
                                  ))
                                ) : <span style={{ fontSize: 10, color: "var(--app-text-muted)" }}>None</span>}
                              </div>
                              {/* Left Tasks */}
                              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                <span style={{ fontSize: 8, color: "var(--app-text-muted)", fontWeight: 600 }}>PENDING</span>
                                {s.tasks.filter(t => !t.completed && t.text.trim()).length > 0 ? (
                                  s.tasks.filter(t => !t.completed && t.text.trim()).map((t, ti) => (
                                    <div key={ti} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                      <div style={{ width: 4, height: 4, borderRadius: "50%", background: "var(--app-border-hover)" }} />
                                      <span style={{ fontSize: 11, color: "var(--app-text-secondary)" }}>{t.text}</span>
                                    </div>
                                  ))
                                ) : <span style={{ fontSize: 10, color: "var(--app-text-muted)" }}>None</span>}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <div style={{ fontSize: 12, color: "var(--app-text-muted)", textAlign: "center", padding: 60 }}>
                      No focus sessions recorded for this day.
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
      </div>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function PomodoroApp() {
  const [settings, setSettings] = useState(freshSettings);
  const [mode, setMode] = useState("work");
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [sessionCount, setSessionCount] = useState(0);
  const [pomodoroCount, setPomodoroCount] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [settingsInput, setSettingsInput] = useState(freshSettings);
  const [loaded, setLoaded] = useState(false);
  const [isSplashActive, setIsSplashActive] = useState(true);
  const [focusTasks, setFocusTasks] = useState(() => freshSettings().focusTasks);
  const [currentQuote, setCurrentQuote] = useState(QUOTES[0]);

  const handleToggleTask = (id) => {
    setFocusTasks(prev => {
      const next = prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t);
      // Persist
      const current = settingsRef.current;
      const updatedSettings = { ...current, focusTasks: next };
      settingsRef.current = updatedSettings;
      storage.set("settings", JSON.stringify(updatedSettings));
      return next;
    });
  };

  const handleTaskChange = (id, text) => {
    setFocusTasks(prev => {
      const next = prev.map(t => t.id === id ? { ...t, text } : t);
      // Persist
      const current = settingsRef.current;
      const updatedSettings = { ...current, focusTasks: next };
      settingsRef.current = updatedSettings;
      storage.set("settings", JSON.stringify(updatedSettings));
      return next;
    });
  };

  const handleAddTask = () => {
    if (focusTasks.length >= 5) return;
    setFocusTasks(prev => {
      const next = [...prev, { id: Date.now(), text: "", completed: false }];
      // Persist
      const current = settingsRef.current;
      const updatedSettings = { ...current, focusTasks: next };
      settingsRef.current = updatedSettings;
      storage.set("settings", JSON.stringify(updatedSettings));
      return next;
    });
  };

  const handleRemoveTask = (id) => {
    setFocusTasks(prev => {
      let next = prev.filter(t => t.id !== id);
      if (next.length === 0) next = [{ id: Date.now(), text: "", completed: false }];
      // Persist
      const current = settingsRef.current;
      const updatedSettings = { ...current, focusTasks: next };
      settingsRef.current = updatedSettings;
      storage.set("settings", JSON.stringify(updatedSettings));
      return next;
    });
  };

  const handleTaskKeyDown = (e, id, index) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const task = focusTasks.find(t => t.id === id);
      if (task && task.text.trim()) {
        if (index === focusTasks.length - 1 && focusTasks.length < 5) {
          handleAddTask();
        } else if (index < focusTasks.length - 1) {
          // Focus next input if it exists
          const inputs = document.querySelectorAll('.task-input');
          if (inputs[index + 1]) inputs[index + 1].focus();
        }
      }
    } else if (e.key === "Escape") {
      const task = focusTasks.find(t => t.id === id);
      if (!task.text.trim() && focusTasks.length > 1) {
        handleRemoveTask(id);
      } else {
        e.target.blur();
      }
    }
  };
  const [lockedNotice, setLockedNotice] = useState(false);
  // Phase 2
  const [subject, setSubject] = useState("Physics");
  const [newSubjectInput, setNewSubjectInput] = useState("");
  const [isAddingCustom, setIsAddingCustom] = useState(false);
  const [view, setView] = useState("timer");
  const [history, setHistory] = useState([]);
  // Music state
  const [currentTrack, setCurrentTrack] = useState(AMBIANCE_TRACKS[0]);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [musicVolume, setMusicVolume] = useState(0.5);
  const [ytPlayer, setYtPlayer] = useState(null);
  const [ytVideoTitle, setYtVideoTitle] = useState("");
  const [ytArtist, setYtArtist] = useState("");
  const [ytCurrentTime, setYtCurrentTime] = useState(0);
  const [ytDuration, setYtDuration] = useState(0);
  const [ytLoading, setYtLoading] = useState(false);
  const [ytUrlError, setYtUrlError] = useState("");
  // Local player progress tracking
  const [localCurrentTime, setLocalCurrentTime] = useState(0);
  const [localDuration, setLocalDuration] = useState(0);
  const localProgressRef = useRef(null);

  const howlsRef = useRef({});
  const scrollRef = useRef(null);
  const ytPlayerRef = useRef(null);
  const lockedTimerRef = useRef(null);
  const viewTimerRef = useRef(null);
  const autoStartRef = useRef(null);
  const startTimestampRef = useRef(null);
  const initialTimeLeftRef = useRef(0);
  const ytProgressRef = useRef(null); // interval for yt progress polling
  const resetTimerRef = useRef(null);
  const skipBreakRef = useRef(null);
  const toggleRunningRef = useRef(null);
  const timeLeftRef = useRef(timeLeft); // ref for actual time left (for skip duration calc)

  const modeRef = useRef(mode);
  const settingsRef = useRef(settings);
  const subjectRef = useRef(subject);
  const focusTasksRef = useRef(focusTasks);

  // Music refs for use in handleSessionEnd (avoids stale closures)
  const currentTrackRef = useRef(currentTrack);
  const ytVideoTitleRef = useRef(ytVideoTitle);
  const ytArtistRef = useRef(ytArtist);
  const isMusicPlayingRef = useRef(isMusicPlaying);
  const toggleMusicRef = useRef(null);
  const isClearingRef = useRef(false);
  const [isClearingData, setIsClearingData] = useState(false);
  const [isChangingView, setIsChangingView] = useState(false);
  const [confirmConfig, setConfirmConfig] = useState(null); // { message, onConfirm }
  const [isZenMode, setIsZenMode] = useState(false);

  const toggleZenMode = useCallback(() => {
    setIsZenMode((v) => !v);
  }, []);

  const cycleTheme = useCallback(() => {
    const themeKeys = Object.keys(THEMES);
    const currentIndex = themeKeys.indexOf(settings.theme || "amber");
    const nextTheme = themeKeys[(currentIndex + 1) % themeKeys.length];
    setSettings((s) => {
      const updated = { ...s, theme: nextTheme };
      storage.set("settings", updated).catch(() => {});
      return updated;
    });
    setSettingsInput((s) => ({ ...s, theme: nextTheme }));
  }, [settings.theme]);

  const handleViewChange = (newView) => {
    if (view === newView) return;
    if (newView !== "timer") {
      setIsZenMode(false);
    }
    if (viewTimerRef.current) clearTimeout(viewTimerRef.current);
    setIsChangingView(true);
    viewTimerRef.current = setTimeout(() => {
      setView(newView);
      setIsChangingView(false);
      viewTimerRef.current = null;
    }, 300);
  };

  useEffect(() => {
    modeRef.current = mode;
    settingsRef.current = settings;
    subjectRef.current = subject;
    focusTasksRef.current = focusTasks;
  }, [mode, settings, subject, focusTasks]);

  useEffect(() => {
    timeLeftRef.current = timeLeft;
  }, [timeLeft]);

  useEffect(() => {
    currentTrackRef.current = currentTrack;
  }, [currentTrack]);

  useEffect(() => {
    ytVideoTitleRef.current = ytVideoTitle;
  }, [ytVideoTitle]);

  useEffect(() => {
    ytArtistRef.current = ytArtist;
  }, [ytArtist]);

  useEffect(() => {
    isMusicPlayingRef.current = isMusicPlaying;
  }, [isMusicPlaying]);

  // ── Derived ────────────────────────────────────────────────────────────────
  const allSubjects = useMemo(
    () => [...DEFAULT_SUBJECTS, ...(settings.customSubjects || [])],
    [settings.customSubjects],
  );
  const activeTheme = THEMES[settings.theme] || THEMES.amber;
  const subjectDot = useCallback(
    (s) => {
      const idx = allSubjects.indexOf(s);
      if (idx === -1) return "#333";
      if (idx === 0) return activeTheme.color;
      return SUBJECT_DOTS[idx % SUBJECT_DOTS.length];
    },
    [allSubjects, activeTheme.color],
  );

  const accent = mode === "work" ? subjectDot(subject) : (activeTheme.accent[mode] || ACCENT[mode]);
  const amb = AMBIANCE[mode];
  const totalSecs = settings[MODES[mode].key] * 60;
  const progress = totalSecs > 0 ? (totalSecs - timeLeft) / totalSecs : 0;
  const dialSize = isZenMode ? 340 : 260;
  const dialRadius = isZenMode ? 144 : 110;
  const dialCenter = dialSize / 2;
  const R = dialRadius;
  const todayKey = localDateKey();
  const todayFocusMins = useMemo(
    () =>
      history.reduce(
        (sum, session) =>
          session?.type === "work" && sessionDateKey(session) === todayKey
            ? sum + (parseFloat(session.duration) || 0)
            : sum,
        0,
      ),
    [history, todayKey],
  );
  const mins = String(Math.floor(timeLeft / 60)).padStart(2, "0");
  const secs = String(timeLeft % 60).padStart(2, "0");
  const chromeOp = isRunning ? 0.2 : 1;
  const subjectOp = isRunning ? 0.35 : 1;

  // ── Load settings ──────────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      // Pick a random quote from API with fallback - NON-BLOCKING
      fetch("https://dummyjson.com/quotes/random")
        .then(res => res.ok ? res.json() : Promise.reject())
        .then(data => setCurrentQuote({ text: data.quote, author: data.author }))
        .catch(() => {
          const randomQuote = QUOTES[Math.floor(Math.random() * QUOTES.length)];
          setCurrentQuote(randomQuote);
        });

      try {
        const r = await storage.get("settings");
        if (r) {
          const parsed = JSON.parse(r.value);
          const s = { ...freshSettings(), ...(parsed && typeof parsed === "object" ? parsed : {}) };

          setSettings(s);
          setSettingsInput(s);
          setTimeLeft(s.workDuration * 60);

          // Restore persisted pomodoro count
          if (typeof s.pomodoroCount === "number") {
            setPomodoroCount(s.pomodoroCount % 4);
          }

          // Restore focus tasks
          if (Array.isArray(s.focusTasks) && s.focusTasks.length) {
            setFocusTasks(s.focusTasks);
          }

          // Restore last selected subject
          if (s.lastSubject && allSubjects.includes(s.lastSubject)) {
            setSubject(s.lastSubject);
          }

          // Restore persisted music volume and track
          if (typeof s.musicVolume === "number") {
            setMusicVolume(s.musicVolume);
          }
          if (s.lastTrackId && s.lastTrackId !== "none") {
            const found = AMBIANCE_TRACKS.find((t) => t.id === s.lastTrackId);
            if (found) setCurrentTrack(found);
          }
        } else {
          setTimeLeft(25 * 60);
        }
      } catch {
        setTimeLeft(25 * 60);
      }
      setLoaded(true);
      // Keep the node mounted until its CSS fade-out has actually finished.
      setTimeout(() => setIsSplashActive(false), 2400);
    })();
  // allSubjects is read only for one-time restore; adding it would re-run setup on edits.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Load today's session count ─────────────────────────────────────────────
  const loadTodaySessionCount = useCallback(async () => {
    try {
      const today = localDateKey();
      const r = await storage.list(`sessions:${today}`);
      const keys = r?.keys || [];
      const data = await Promise.all(
        keys.map(async (k) => {
          const val = await storage.get(k);
          if (!val) return null;
          try {
            return JSON.parse(val.value);
          } catch {
            return null;
          }
        }),
      );
      setSessionCount(data.filter((s) => s?.type === "work").length);
    } catch {}
  }, []);

  useEffect(() => {
    loadTodaySessionCount();
  }, [loadTodaySessionCount]);

  // ── Load session history ──────────────────────────────────────────────────
  const loadHistory = useCallback(async () => {
    try {
      const r = await storage.list("sessions:");
      if (r?.keys) {
        const sorted = r.keys.sort().reverse();
        const data = await Promise.all(
          sorted.slice(0, 5000).map(async (k) => {
            const val = await storage.get(k);
            if (!val) return null;
            try {
              return JSON.parse(val.value);
            } catch {
              return null;
            }
          }),
        );
        setHistory(data.filter(Boolean));
      }
    } catch {}
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory, sessionCount]);

  // Export every stored session, not just the in-memory window.
  const exportAllHistory = useCallback(async () => {
    try {
      const listed = await storage.list("sessions:");
      const sessions = await Promise.all(
        listed.keys.map(async (key) => {
          const value = await storage.get(key);
          if (!value) return null;
          try {
            return JSON.parse(value.value);
          } catch {
            return null;
          }
        }),
      );
      downloadCSV(
        sessions.filter(Boolean),
        `study-history-${localDateKey()}.csv`,
      );
    } catch {
      downloadCSV(history, `study-history-${localDateKey()}.csv`);
    }
  }, [history]);

  // Persist the selected subject so a reload doesn't silently reset it.
  useEffect(() => {
    if (!loaded) return;
    const current = settingsRef.current;
    if (current.lastSubject === subject) return;
    const updated = { ...current, lastSubject: subject };
    settingsRef.current = updated;
    storage.set("settings", JSON.stringify(updated));
  }, [subject, loaded]);

  // ── Volume ref so initYtPlayer can always read the latest value ───────────
  const musicVolumeRef = useRef(musicVolume);
  useEffect(() => {
    musicVolumeRef.current = musicVolume;
  }, [musicVolume]);

  // ── Persist music volume and track selection ──────────────────────────────
  useEffect(() => {
    const t = setTimeout(async () => {
      try {
        const current = settingsRef.current;
        if (
          current.musicVolume !== musicVolume ||
          current.lastTrackId !== currentTrack.id
        ) {
          const updated = {
            ...current,
            musicVolume,
            lastTrackId: currentTrack.id,
          };
          settingsRef.current = updated;
          await storage.set("settings", JSON.stringify(updated));
        }
      } catch {}
    }, 500);
    return () => clearTimeout(t);
  }, [musicVolume, currentTrack.id]);

  // ── Stop all local Howls ───────────────────────────────────────────────────
  const stopAllHowls = useCallback(() => {
    Object.values(howlsRef.current).forEach((howl) => {
      try {
        howl.stop();
        howl.unload();
      } catch {}
    });
    howlsRef.current = {};
    if (localProgressRef.current) {
      clearInterval(localProgressRef.current);
      localProgressRef.current = null;
    }
    setLocalCurrentTime(0);
    setLocalDuration(0);
  }, []);

  // ── YouTube Logic ─────────────────────────────────────────────────────────
  const initYtPlayer = useCallback(() => {
    if (ytPlayerRef.current) {
      try {
        ytPlayerRef.current.destroy();
      } catch {}
      ytPlayerRef.current = null;
    }
    setYtPlayer(null);
    setYtVideoTitle("");
    setYtArtist("");
    setYtCurrentTime(0);
    setYtDuration(0);
    setYtUrlError("");

    const parsed = parseYouTubeUrl(settingsRef.current.youtubeUrl);
    if (!parsed) {
      setYtUrlError(
        "Enter a valid YouTube video URL, playlist URL, or 11-character video ID.",
      );
      setYtLoading(false);
      return;
    }
    const { videoId, listId } = parsed;

    // Container must exist and be visible to the iframe API — we hide it offscreen
    const container = document.getElementById("yt-player-hidden");
    if (!container) return;
    while (container.firstChild) container.removeChild(container.firstChild);
    const inner = document.createElement("div");
    inner.id = "yt-player-inner";
    container.appendChild(inner);

    setYtLoading(true);

    new window.YT.Player("yt-player-inner", {
      height: "1",
      width: "1",
      videoId: videoId || undefined,
      playerVars: {
        listType: listId ? "playlist" : undefined,
        list: listId || undefined,
        autoplay: 0,
        controls: 0,
        disablekb: 1,
        enablejsapi: 1,
        origin: window.location.origin,
        rel: 0,
      },
      events: {
        onReady: (event) => {
          ytPlayerRef.current = event.target;
          setYtPlayer(event.target);
          setYtLoading(false);
          try {
            event.target.setVolume(musicVolumeRef.current * 100);
            const d = event.target.getVideoData();
            if (d?.title) setYtVideoTitle(d.title);
            if (d?.author) setYtArtist(d.author);
            const dur = event.target.getDuration();
            if (dur) setYtDuration(dur);
          } catch {}
        },
        onStateChange: (event) => {
          const S = window.YT.PlayerState;
          if (event.data === S.PLAYING) {
            setIsMusicPlaying(true);
            setYtLoading(false);
            try {
              const d = event.target.getVideoData();
              if (d?.title) setYtVideoTitle(d.title);
              if (d?.author) setYtArtist(d.author);
              const dur = event.target.getDuration();
              if (dur) setYtDuration(dur);
            } catch {}
          } else if (event.data === S.PAUSED) {
            setIsMusicPlaying(false);
          } else if (event.data === S.ENDED) {
            event.target.nextVideo
              ? event.target.nextVideo()
              : event.target.playVideo();
          } else if (event.data === S.BUFFERING) {
            setYtLoading(true);
          } else if (event.data === S.CUED) {
            setYtLoading(false);
          }
        },
        onError: (event) => {
          setYtLoading(false);
          const errorCodes = {
            2: "Invalid video ID or URL",
            5: "Video content can't be played in an embedded player",
            100: "Video not found or has been removed",
            101: "Video owner does not allow embedded playback",
            150: "Video owner does not allow embedded playback",
          };
          setYtUrlError(
            errorCodes[event.data] || "YouTube player error occurred",
          );
        },
      },
    });
  }, []); // no deps — reads via refs

  // Load YT API and init player when source is youtube
  useEffect(() => {
    if (settings.musicSource !== "youtube") {
      // Switching away from YT → destroy player
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {}
        ytPlayerRef.current = null;
      }
      setYtPlayer(null);
      setIsMusicPlaying(false);
      setYtUrlError("");
      return;
    }

    // Stop any local audio first
    stopAllHowls();
    setCurrentTrack(
      AMBIANCE_TRACKS.find((t) => t.id === settingsRef.current.lastTrackId) ||
        AMBIANCE_TRACKS[0],
    );
    setIsMusicPlaying(false);

    let cancelled = false;
    loadYouTubeIframeAPI()
      .then(() => {
        if (cancelled) return;
        setTimeout(() => {
          if (!cancelled) initYtPlayer();
        }, 150);
      })
      .catch(() => {
        if (!cancelled) {
          setYtLoading(false);
          setYtUrlError("Could not load the YouTube player. Check your connection.");
        }
      });

    return () => {
      cancelled = true;
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {}
        ytPlayerRef.current = null;
      }
    };
  }, [settings.musicSource, settings.youtubeUrl, initYtPlayer, stopAllHowls]);

  // When switching to local mode — stop YT
  useEffect(() => {
    if (settings.musicSource === "local") {
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.pauseVideo();
        } catch {}
      }
    }
  }, [settings.musicSource]);

  // YouTube progress polling
  useEffect(() => {
    if (ytProgressRef.current) {
      clearInterval(ytProgressRef.current);
      ytProgressRef.current = null;
    }
    if (
      isMusicPlaying &&
      settings.musicSource === "youtube" &&
      ytPlayerRef.current
    ) {
      ytProgressRef.current = setInterval(() => {
        try {
          const p = ytPlayerRef.current;
          if (!p || typeof p.getCurrentTime !== "function") return;
          setYtCurrentTime(p.getCurrentTime() || 0);
          const dur = p.getDuration();
          if (dur > 0) setYtDuration(dur);
          const d = p.getVideoData();
          if (d?.title) setYtVideoTitle(d.title);
          if (d?.author) setYtArtist(d.author);
        } catch {}
      }, 1000);
    }
    return () => {
      if (ytProgressRef.current) {
        clearInterval(ytProgressRef.current);
        ytProgressRef.current = null;
      }
    };
  }, [isMusicPlaying, settings.musicSource]);

  // Local progress polling
  useEffect(() => {
    if (localProgressRef.current) {
      clearInterval(localProgressRef.current);
      localProgressRef.current = null;
    }
    if (
      isMusicPlaying &&
      settings.musicSource === "local" &&
      currentTrack.id !== "none"
    ) {
      localProgressRef.current = setInterval(() => {
        try {
          const howl = howlsRef.current[currentTrack.id];
          if (!howl) return;
          const seek = howl.seek();
          if (typeof seek === "number") setLocalCurrentTime(seek);
          const dur = howl.duration();
          if (dur > 0) setLocalDuration(dur);
        } catch {}
      }, 1000);
    }
    return () => {
      if (localProgressRef.current) {
        clearInterval(localProgressRef.current);
        localProgressRef.current = null;
      }
    };
  }, [isMusicPlaying, settings.musicSource, currentTrack.id]);

  // ── Cleanup on unmount ─────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (localProgressRef.current) clearInterval(localProgressRef.current);
      if (ytProgressRef.current) clearInterval(ytProgressRef.current);
      if (autoStartRef.current) clearTimeout(autoStartRef.current);
      if (lockedTimerRef.current) clearTimeout(lockedTimerRef.current);
      if (viewTimerRef.current) clearTimeout(viewTimerRef.current);
      Object.values(howlsRef.current).forEach((howl) => {
        try {
          howl.unload();
        } catch {}
      });
      howlsRef.current = {};
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {}
        ytPlayerRef.current = null;
      }
      closeAudio();
    };
  }, []);

  // ── Music controls ─────────────────────────────────────────────────────────
  const getOrCreateHowl = useCallback((track) => {
    const existing = howlsRef.current[track.id];
    if (existing) return existing;

    const howl = new Howl({
      src: [track.url],
      html5: true,
      loop: true,
      volume: musicVolumeRef.current,
      onload: () => setLocalDuration(howl.duration()),
    });
    howlsRef.current[track.id] = howl;
    return howl;
  }, []);

  const toggleMusic = useCallback(() => {
    if (settings.musicSource === "youtube") {
      if (!ytPlayerRef.current) return;
      try {
        if (isMusicPlaying) ytPlayerRef.current.pauseVideo();
        else ytPlayerRef.current.playVideo();
      } catch {}
      return;
    }
    // Local
    let track = currentTrack;
    if (track.id === "none") {
      // Pick first real track if none is selected
      track = AMBIANCE_TRACKS[1];
      setCurrentTrack(track);
    }
    const howl = getOrCreateHowl(track);
    if (isMusicPlaying) {
      howl.pause();
      setIsMusicPlaying(false);
    } else {
      howl.play();
      setIsMusicPlaying(true);
    }
  }, [settings.musicSource, currentTrack, isMusicPlaying, getOrCreateHowl]);

  useEffect(() => {
    toggleMusicRef.current = toggleMusic;
  }, [toggleMusic]);

  const ytNextTrack = useCallback(() => {
    try {
      ytPlayerRef.current?.nextVideo();
    } catch {}
  }, []);
  const ytPrevTrack = useCallback(() => {
    try {
      ytPlayerRef.current?.previousVideo();
    } catch {}
  }, []);

  const seekMusic = useCallback(
    (fraction) => {
      if (settings.musicSource === "youtube") {
        if (!ytPlayerRef.current || !ytDuration) return;
        try {
          ytPlayerRef.current.seekTo(fraction * ytDuration, true);
        } catch {}
      } else {
        const howl = howlsRef.current[currentTrack.id];
        if (!howl || !localDuration) return;
        try {
          howl.seek(fraction * localDuration);
          setLocalCurrentTime(fraction * localDuration);
        } catch {}
      }
    },
    [settings.musicSource, ytDuration, currentTrack.id, localDuration],
  );

  const switchTrack = useCallback(
    (track) => {
      if (settings.musicSource === "youtube") return;
      // Howler instances are not reusable across track changes; unload them
      // instead of leaving a new Howl in the map every time.
      Object.entries(howlsRef.current).forEach(([id, howl]) => {
        try {
          howl.stop();
          howl.unload();
        } catch {}
        delete howlsRef.current[id];
      });
      setLocalCurrentTime(0);
      setLocalDuration(0);
      setCurrentTrack(track);
      setIsMusicPlaying(false);
      if (track.id !== "none") {
        const howl = getOrCreateHowl(track);
        howl.play();
        setIsMusicPlaying(true);
      }
    },
    [settings.musicSource, getOrCreateHowl],
  );

  // Volume sync
  useEffect(() => {
    if (settings.musicSource === "youtube" && ytPlayerRef.current) {
      try {
        ytPlayerRef.current.setVolume(musicVolume * 100);
      } catch {}
    } else {
      const howl = howlsRef.current[currentTrack.id];
      if (howl)
        try {
          howl.volume(musicVolume);
        } catch {}
    }
  }, [musicVolume, currentTrack.id, settings.musicSource]);

  // ── Session end (BUG FIX: saves actual time spent, not full duration) ─────
  // Also fixed: uses refs for music metadata to avoid stale closures
  const handleSessionEnd = useCallback(async (skipped = false) => {
    const m = modeRef.current;
    const s = settingsRef.current;
    const sub = subjectRef.current;

    // Play appropriate end sound
    if (m === "work") playFocusEnd(s.alertSound || "chime");
    else playBreakEnd(s.alertSound || "chime");

    // Browser Notification
    if (s.notificationsEnabled) {
      if (m === "work") {
        sendTimerNotification("Focus Session Complete! 🎉", {
          body: skipped
            ? "Session skipped. Ready for your break?"
            : "Great job! Time for a well-deserved break.",
        });
      } else {
        sendTimerNotification("Break Ended! ⚡", {
          body: "Ready to dive back into focus flow?",
        });
      }
    }

    setIsRunning(false);

    if (m === "work") {
      const now = new Date();
      const dateStr = localDateKey(now);
      const totalDurationSecs = s.workDuration * 60;
      const elapsedSecs = Math.max(0, totalDurationSecs - timeLeftRef.current);
      // Only save if at least 30 seconds elapsed (prevent accidental saves)
      const actualMins = Math.round((elapsedSecs / 60) * 100) / 100;
      if (elapsedSecs >= 30 || !skipped) {
        const durationToSave = skipped ? actualMins : s.workDuration;
        // Capture what music was playing for future analytics — use refs for freshness
        const ct = currentTrackRef.current;
        const ytTitle = ytVideoTitleRef.current;
        const ytArt = ytArtistRef.current;
        const currentTasks = focusTasksRef.current;
        const musicMeta =
          s.musicSource === "youtube"
            ? {
                musicSource: "youtube",
                musicTitle: ytTitle || "",
                musicArtist: ytArt || "",
              }
            : ct.id !== "none"
              ? {
                  musicSource: "local",
                  musicTitle: ct.name,
                  musicArtist: ct.artist,
                }
              : { musicSource: "none", musicTitle: "", musicArtist: "" };
        try {
          await storage.set(
            `sessions:${dateStr}-${now.getTime()}`,
            JSON.stringify({
              subject: sub,
              duration: durationToSave,
              completedAt: now.toISOString(),
              type: "work",
              tasks: currentTasks.map(t => ({ text: t.text, completed: t.completed })),
              ...musicMeta,
            }),
          );
        } catch {}
        loadTodaySessionCount();
      }
      if (skipped) {
        // Skipping focus work must not earn a long break.
        setMode("short");
        setTimeLeft(s.shortBreak * 60);
      } else {
        setPomodoroCount((previous) => {
          const next = (previous + 1) % 4;
          const updatedSettings = {
            ...settingsRef.current,
            pomodoroCount: next,
          };
          settingsRef.current = updatedSettings;
          storage.set("settings", JSON.stringify(updatedSettings));

          if (next === 0) {
            setMode("long");
            setTimeLeft(s.longBreak * 60);
          } else {
            setMode("short");
            setTimeLeft(s.shortBreak * 60);
          }
          return next;
        });
      }
    } else {
      setMode("work");
      setTimeLeft(s.workDuration * 60);
    }

    if (s.autoStart) {
      if (autoStartRef.current) clearTimeout(autoStartRef.current);
      autoStartRef.current = setTimeout(() => {
        autoStartRef.current = null;
        playStart();
        setIsRunning(true);
      }, 1000);
    }
  }, [loadTodaySessionCount]);

  // ── Timer tick ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isRunning) {
      startTimestampRef.current = null;
      return;
    }
    if (startTimestampRef.current === null) {
      startTimestampRef.current = Date.now();
      initialTimeLeftRef.current = timeLeftRef.current;
    }

    const id = setInterval(() => {
      if (settingsRef.current.tickSound) playTick();

      const elapsed = Math.floor((Date.now() - startTimestampRef.current) / 1000);
      const newTimeLeft = Math.max(0, initialTimeLeftRef.current - elapsed);

      setTimeLeft(newTimeLeft);

      if (newTimeLeft <= 0) {
        clearInterval(id);
        handleSessionEnd(false);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [isRunning, handleSessionEnd]);

  // ── Keyboard shortcuts ───────────────────────────────────────────────────
  useEffect(() => {
    const h = (e) => {
      const isInput =
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target?.isContentEditable;
      if (isInput) return;

      if (e.key === "Escape") {
        if (showShortcuts) {
          setShowShortcuts(false);
          return;
        }
        if (showSettings) {
          setSettingsInput(settings);
          setShowSettings(false);
          return;
        }
        if (isZenMode) {
          setIsZenMode(false);
          return;
        }
      }

      if (showSettings) return;

      if (e.key === "?" || (e.shiftKey && e.key === "/")) {
        e.preventDefault();
        setShowShortcuts((v) => !v);
        return;
      }

      if (e.key === "z" || e.key === "Z") {
        e.preventDefault();
        if (view === "timer") {
          setIsZenMode((v) => !v);
        }
        return;
      }

      if (e.key === "t" || e.key === "T") {
        e.preventDefault();
        cycleTheme();
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        if (view !== "timer") return;
        if (toggleRunningRef.current) toggleRunningRef.current();
        return;
      }

      if (e.key === "r" || e.key === "R") {
        if (view === "timer") {
          e.preventDefault();
          if (resetTimerRef.current) resetTimerRef.current();
        }
        return;
      }

      if (e.key === "s" || e.key === "S") {
        if (view === "timer") {
          e.preventDefault();
          if (mode === "work") {
            handleSessionEnd(true);
          } else if (skipBreakRef.current) {
            skipBreakRef.current();
          }
        }
        return;
      }

      if (e.key === "m" || e.key === "M") {
        e.preventDefault();
        if (toggleMusicRef.current) toggleMusicRef.current();
        return;
      }
    };

    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [showSettings, showShortcuts, isZenMode, cycleTheme, view, mode, settings, handleSessionEnd]);

  // ── Document title reflects timer state ────────────────────────────────────
  useEffect(() => {
    if (isRunning) {
      document.title = `${mins}:${secs} — ${MODES[mode].label} | Pomodoro`;
    } else {
      document.title = "Pomodoro Focus App";
    }
  }, [isRunning, mins, secs, mode]);

  useEffect(() => {
    return () => {
      document.title = "Pomodoro Focus App";
    };
  }, []);

  // ── Scroll selected subject to center ─────────────────────────────────────
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!scrollRef.current) return;
      const container = scrollRef.current;
      const activeItem = container.querySelector(".subj-pill.active");
      if (activeItem) {
        const center = container.offsetWidth / 2;
        const itemCenter = activeItem.offsetLeft + activeItem.offsetWidth / 2;
        container.scrollTo?.({ left: itemCenter - center, behavior: "smooth" });
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [subject, isAddingCustom, allSubjects.length]);

  const clearAutoStart = () => {
    if (autoStartRef.current) {
      clearTimeout(autoStartRef.current);
      autoStartRef.current = null;
    }
  };

  // ── Mode switch — blocked while running ────────────────────────────────────
  const switchMode = (m) => {
    if (isRunning) {
      setLockedNotice(true);
      if (lockedTimerRef.current) clearTimeout(lockedTimerRef.current);
      lockedTimerRef.current = setTimeout(() => setLockedNotice(false), 2000);
      return;
    }
    clearAutoStart();
    setMode(m);
    startTimestampRef.current = null;
    setTimeLeft(settings[MODES[m].key] * 60);
  };

  const resetTimer = () => {
    clearAutoStart();
    if (isRunning) playPause();
    setIsRunning(false);
    startTimestampRef.current = null;
    setTimeLeft(settings[MODES[mode].key] * 60);
  };
  resetTimerRef.current = resetTimer;

  const addFiveMinutes = () => {
    const max = settings[MODES[mode].key] * 60 + 600;
    setTimeLeft((current) => Math.min(current + 300, max));
  };

  const skipBreak = () => {
    if (mode === "work") return;
    clearAutoStart();
    setIsRunning(false);
    setTimeLeft(settings.workDuration * 60);
    setMode("work");
  };
  skipBreakRef.current = skipBreak;

  const toggleRunning = () => {
    const willRun = !isRunning;
    unlockAudio();
    if (willRun) {
      clearAutoStart();
      playStart();
      startTimestampRef.current = Date.now();
      initialTimeLeftRef.current = timeLeft;
      if (settings.autoPlayMusic && !isMusicPlaying) {
        setTimeout(() => {
          if (toggleMusicRef.current) toggleMusicRef.current();
        }, 80);
      }
    } else {
      clearAutoStart();
      playPause();
      startTimestampRef.current = null;
    }
    setIsRunning(willRun);
  };
  toggleRunningRef.current = toggleRunning;

  // ── Settings save ──────────────────────────────────────────────────────────
  const applySettings = async () => {
    const s = { ...settingsInput };
    ["workDuration", "shortBreak", "longBreak"].forEach((k) => {
      s[k] = Math.max(1, Math.min(120, parseInt(s[k]) || 1));
    });
    // Preserve runtime persisted values
    s.musicVolume = musicVolume;
    s.lastTrackId = currentTrack.id;
    s.lastSubject = subject;
    s.focusTasks = focusTasks;
    // Validate youtube URL if youtube is selected
    if (s.musicSource === "youtube" && s.youtubeUrl) {
      if (!isValidYouTubeUrl(s.youtubeUrl)) {
        setYtUrlError("Invalid YouTube URL. Please check and try again.");
        // Still save other settings but flag the error
      } else {
        setYtUrlError("");
      }
    }
    // Sanitize custom subjects
    s.customSubjects = (s.customSubjects || []).map((subj) =>
      subj.trim().slice(0, 30),
    );
    setSettings(s);
    try {
      await storage.set("settings", JSON.stringify(s));
    } catch {}
    setTimeLeft(s[MODES[mode].key] * 60);
    setIsRunning(false);
    setShowSettings(false);
  };

  const closeSettings = () => {
    setSettingsInput(settings);
    setShowSettings(false);
  };

  const handleToggleNotifications = async () => {
    if (!settingsInput.notificationsEnabled) {
      const perm = await requestNotificationPermission();
      if (perm === "granted") {
        setSettingsInput((s) => ({ ...s, notificationsEnabled: true }));
        sendTimerNotification("Notifications Enabled! 🔔", {
          body: "You'll receive alerts when your sessions and breaks finish.",
        });
      }
    } else {
      setSettingsInput((s) => ({ ...s, notificationsEnabled: false }));
    }
  };

  const saveSettings = () => {
    if (isRunning) {
      setConfirmConfig({
        message: "Saving settings will stop the running timer. Continue?",
        onConfirm: async () => {
          clearAutoStart();
          await applySettings();
        },
      });
      return;
    }
    applySettings();
  };

  // ── Custom subject management ──────────────────────────────────────────────
  const addCustomSubject = async (fromMain = false) => {
    const val = newSubjectInput.trim().slice(0, 30);
    if (!val) {
      if (fromMain) setIsAddingCustom(false);
      return;
    }

    const all = [...DEFAULT_SUBJECTS, ...(settings.customSubjects || [])];
    if (all.length >= 20) {
      // Cap at 20 subjects max
      if (fromMain) setIsAddingCustom(false);
      return;
    }
    if (all.map((s) => s.toLowerCase()).includes(val.toLowerCase())) {
      setSubject(all.find((s) => s.toLowerCase() === val.toLowerCase()));
      setNewSubjectInput("");
      if (fromMain) setIsAddingCustom(false);
      return;
    }

    const newSettings = {
      ...settings,
      customSubjects: [...(settings.customSubjects || []), val],
    };
    setSettings(newSettings);
    setSettingsInput(newSettings);
    setSubject(val);
    setNewSubjectInput("");
    if (fromMain) setIsAddingCustom(false);

    try {
      await storage.set("settings", JSON.stringify(newSettings));
    } catch {}
  };

  const removeCustomSubject = async (subj) => {
    const newCustomSubjects = (settings.customSubjects || []).filter(
      (x) => x !== subj,
    );
    const newSettings = { ...settings, customSubjects: newCustomSubjects };
    setSettings(newSettings);
    setSettingsInput((s) => ({ ...s, customSubjects: newCustomSubjects }));
    if (subject === subj) setSubject(DEFAULT_SUBJECTS[0]);
    try {
      await storage.set("settings", JSON.stringify(newSettings));
    } catch {}
  };

  const applyPreset = (preset) => {
    setSettingsInput((s) => ({
      ...s,
      workDuration: preset.workDuration,
      shortBreak: preset.shortBreak,
      longBreak: preset.longBreak,
    }));
  };

  // ── Data management helpers (clear today / all) ────────────────────────────
  const clearTodayData = async () => {
    if (isClearingRef.current) return;
    const todayLabel = new Date().toLocaleDateString();
    setConfirmConfig({
      message: `Clear all sessions logged for today (${todayLabel})? This cannot be undone.`,
      onConfirm: async () => {
        isClearingRef.current = true;
        setIsClearingData(true);
        try {
          const todayKey = localDateKey();
          const r = await storage.list(`sessions:${todayKey}`);
          const keys = (r && r.keys) || [];
          await Promise.all(keys.map((key) => storage.remove(key)));
          // Refresh in-memory history and today count
          setHistory((prev) =>
            prev.filter((session) => sessionDateKey(session) !== todayKey),
          );
          setSessionCount(0);
        } catch {
          // ignore and fall through
        } finally {
          isClearingRef.current = false;
          setIsClearingData(false);
        }
      },
    });
  };

  const clearAllData = async () => {
    if (isClearingRef.current) return;
    setConfirmConfig({
      message: "Clear ALL saved sessions and settings on this device? This cannot be undone.",
      onConfirm: async () => {
        isClearingRef.current = true;
        setIsClearingData(true);
        try {
          const r = await storage.list("sessions:");
          const keys = (r && r.keys) || [];
          await Promise.all(keys.map((key) => storage.remove(key)));
          await storage.remove("settings");
          clearAutoStart();
          // Reset in-memory state
          setHistory([]);
          setSessionCount(0);
          const defaults = freshSettings();
          setSettings(defaults);
          setSettingsInput(freshSettings());
          setFocusTasks(defaults.focusTasks);
          setMusicVolume(defaults.musicVolume);
          setCurrentTrack(AMBIANCE_TRACKS[0]);
          setIsMusicPlaying(false);
          setPomodoroCount(0);
          stopAllHowls();
          if (ytPlayerRef.current) {
            try {
              ytPlayerRef.current.destroy();
            } catch {}
            ytPlayerRef.current = null;
          }
          setYtPlayer(null);
          setTimeLeft(defaults.workDuration * 60);
          setMode("work");
          setSubject(DEFAULT_SUBJECTS[0]);
        } catch {
          // ignore and fall through
        } finally {
          isClearingRef.current = false;
          setIsClearingData(false);
        }
      },
    });
  };

  // ── Format time helper ─────────────────────────────────────────────────────
  const fmtTime = useCallback((seconds) => {
    if (!seconds || isNaN(seconds)) return "0:00";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  }, []);

  // ── Shared Music Player Card (used for both local & YT) ───────────────────
  const isYt = settings.musicSource === "youtube";
  const trackTitle = isYt
    ? ytVideoTitle || (ytLoading ? "Loading..." : "YouTube Player")
    : currentTrack.id === "none"
      ? "No track"
      : currentTrack.name;
  const trackArtist = isYt ? ytArtist || "YouTube" : currentTrack.artist || "";
  const currentTimeSec = isYt ? ytCurrentTime : localCurrentTime;
  const durationSec = isYt ? ytDuration : localDuration;
  const isLoading = isYt && ytLoading;

  // Music is "active" if something is playing or a non-none source is set up
  const hasMusicActive =
    isMusicPlaying ||
    (isYt && ytPlayer) ||
    (!isYt && currentTrack.id !== "none");

  if (!loaded)
    return <div style={{ background: "#080808", height: "100vh" }} />;

  return (
    <div
      className="pomodoro-app-container"
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        position: "relative",
        overflowX: "hidden",
        "--accent": accent,
        "--accent-glow": accent + "aa",
        "--accent-glow-op": accent + "33",
        ...(activeTheme.vars || {}),
      }}
    >
      {/* ── Splash Screen ── */}
      {isSplashActive && (
        <div className="splash-screen">
          <div className="splash-logo" style={{ "--accent": ACCENT.work }}>FOCUS</div>
          <div className="splash-progress">
            <div className="splash-progress-bar" style={{ "--accent": ACCENT.work }}></div>
          </div>
        </div>
      )}



      {/* Breathing bg glow for breaks */}
      {amb.breathe && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            pointerEvents: "none",
            background: `radial-gradient(ellipse 65% 55% at 50% 50%, ${accent}1a 0%, transparent 70%)`,
            animation: `breathe ${amb.bspeed} ease-in-out infinite`,
          }}
        />
      )}

      {lockedNotice && (
        <div className="lock-toast">Stop timer to switch mode</div>
      )}

      {/* ── Top Header Navigation Bar ── */}
      <div className="header-bar chrome" style={{ opacity: chromeOp }}>
        <div className="header-brand">
          <div className="brand-badge">
            <span
              className="brand-led"
              style={{
                background: accent,
                boxShadow: isRunning ? `0 0 10px ${accent}` : "none",
              }}
            />
            <span>Pomodoro</span>
            <span className="brand-date">
              /{" "}
              {new Date().toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
              })}
            </span>
          </div>

          <div className="segmented-nav">
            <button
              onClick={() => handleViewChange("timer")}
              className={`segmented-nav-btn ${view === "timer" ? "active" : ""}`}
            >
              Focus
            </button>
            <button
              onClick={() => handleViewChange("stats")}
              className={`segmented-nav-btn ${view === "stats" ? "active" : ""}`}
            >
              Stats
            </button>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {/* Running badge if on stats view */}
          {view === "stats" && isRunning && (
            <button
              onClick={() => handleViewChange("timer")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                background: "var(--app-bg)",
                border: "1px solid " + accent,
                borderRadius: 20,
                padding: "4px 10px",
                cursor: "pointer",
              }}
              title="Timer is running — click to view"
            >
              <div
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: "50%",
                  background: accent,
                  animation: "pulse-dot 1s ease infinite",
                }}
              />
              <span
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: 10,
                  fontWeight: 700,
                  color: accent,
                }}
              >
                {mins}:{secs}
              </span>
            </button>
          )}

          <div
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: 11,
              fontWeight: 600,
              color: "var(--app-text-muted)",
              background: "var(--app-bg)",
              border: "1px solid var(--app-border)",
              padding: "4px 10px",
              borderRadius: 6,
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <span>{sessionCount}</span>
            <span style={{ fontSize: 9, textTransform: "uppercase" }}>today</span>
          </div>

          <button
            className="btn-theme-badge"
            onClick={cycleTheme}
            title={`Active: ${activeTheme.name} (${activeTheme.badge}) — Click or press (T) to cycle theme`}
            aria-label={`Current theme: ${activeTheme.name}. Click to switch theme`}
          >
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: "50%",
                background: activeTheme.color,
                boxShadow: `0 0 6px ${activeTheme.color}`,
              }}
            />
            <span
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: 10,
                fontWeight: 700,
                color: "var(--app-text-primary)",
                letterSpacing: "0.06em",
                textTransform: "uppercase",
              }}
            >
              {activeTheme.name}
            </span>
            <span
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: 9,
                color: "var(--app-text-muted)",
                padding: "1px 4px",
                borderRadius: 3,
                background: "var(--app-surface-elevated)",
                border: "1px solid var(--app-border)",
              }}
            >
              {activeTheme.badge}
            </span>
          </button>

          {view === "timer" && (
            <button
              className={`btn-icon ${isZenMode ? "active" : ""}`}
              onClick={toggleZenMode}
              title={isZenMode ? "Exit Zen Mode (Esc or Z)" : "Zen Desk Clock Mode (Z)"}
              aria-label={isZenMode ? "Exit Zen Mode" : "Enter Zen Mode"}
              style={isZenMode ? { borderColor: "var(--app-accent)", color: "var(--app-accent)" } : {}}
            >
              {isZenMode ? (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="4 14 10 14 10 20" />
                  <polyline points="20 10 14 10 14 4" />
                  <line x1="14" y1="10" x2="21" y2="3" />
                  <line x1="3" y1="21" x2="10" y2="14" />
                </svg>
              ) : (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="15 3 21 3 21 9" />
                  <polyline points="9 21 3 21 3 15" />
                  <line x1="21" y1="3" x2="14" y2="10" />
                  <line x1="3" y1="21" x2="10" y2="14" />
                </svg>
              )}
            </button>
          )}

          <button
            className="btn-icon"
            onClick={() => setShowShortcuts((v) => !v)}
            title="Keyboard shortcuts (?)"
            aria-label="Keyboard shortcuts"
          >
            <span
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              ?
            </span>
          </button>

          <button
            className="btn-icon"
            onClick={() => setShowSettings((v) => !v)}
            title="Settings"
            aria-label="Settings"
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
            >
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          </button>
        </div>
      </div>

      {/* ── YT hidden iframe container — positioned offscreen, NOT display:none
           MOVED OUTSIDE view conditional so it persists across tab switches ── */}
      <div
        id="yt-player-hidden"
        style={{
          position: "fixed",
          left: "-9999px",
          top: 0,
          width: 1,
          height: 1,
          overflow: "hidden",
          opacity: 0,
          pointerEvents: "none",
          zIndex: -1,
        }}
      />

      {/* Zen Mode Exit Pill */}
      {isZenMode && (
        <button
          className="zen-exit-pill"
          onClick={() => setIsZenMode(false)}
          title="Exit Zen Mode (Esc or Z)"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
          <span>EXIT ZEN (ESC)</span>
        </button>
      )}

      {/* ── Main View Switcher ── */}
      <div
        className="view-transition"
        style={{
          width: "100%",
          maxWidth: isZenMode ? 640 : view === "stats" ? 800 : "unset",
          padding: isZenMode ? "60px 20px 40px" : view === "timer" ? "80px 0 40px" : "80px 20px 40px",
          opacity: (isSplashActive || isChangingView) ? 0 : 1,
          transform: (isSplashActive || isChangingView) ? "translateY(20px)" : "translateY(0)",
          display: "flex",
          justifyContent: "center",
          margin: "0 auto",
        }}
      >
        {view === "timer" ? (
          <div className="focus-grid fade-up" style={isZenMode ? { display: "flex", justifyContent: "center", width: "100%" } : {}}>
            {/* Left Column: Stats Summary */}
            {!isZenMode && (
              <div className="focus-side-panel chrome" style={{ opacity: chromeOp, width: "100%", maxWidth: 300 }}>
                <div className="hardware-panel" style={{ width: "100%" }}>
                  <div className="hardware-panel-header">
                    <span className="hardware-panel-title">
                      <span style={{ width: 6, height: 6, borderRadius: "50%", background: accent }} />
                      PERFORMANCE
                    </span>
                    <span className="hardware-panel-badge">{sessionCount} DONE</span>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                      <span className="stats-label">Sessions Today</span>
                      <span className="stats-value" style={{ fontSize: 22 }}>{sessionCount}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                      <span className="stats-label">Focus Total</span>
                      <span className="stats-value" style={{ fontSize: 22 }}>
                        {Math.floor(todayFocusMins / 60)}h {Math.round(todayFocusMins % 60)}m
                      </span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span className="stats-label">Cycle Progress</span>
                      <span style={{ display: "flex", gap: 6 }} aria-label={`${pomodoroCount} of 4 focus sessions`}>
                        {[0, 1, 2, 3].map((index) => (
                          <span
                            key={index}
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: "50%",
                              background: index < pomodoroCount ? accent : "var(--app-border)",
                              boxShadow: index < pomodoroCount ? `0 0 6px ${accent}` : "none",
                            }}
                          />
                        ))}
                      </span>
                    </div>
                    <div style={{ marginTop: 4, borderTop: "1px solid var(--app-border)", paddingTop: 10 }}>
                      <span className="stats-label" style={{ display: "block", marginBottom: 8 }}>Recent Tracks / Subjects</span>
                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        {(() => {
                          const workHistory = history.filter(s => s.type === "work");
                          const recent = Array.from(new Set(workHistory.slice(0, 20).map(s => s.subject))).slice(0, 3);
                          return recent.length > 0 ? recent.map(s => (
                            <div key={s} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              <span className="subj-dot" style={{ background: subjectDot(s), width: 5, height: 5 }} />
                              <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--app-text-secondary)" }}>{s}</span>
                            </div>
                          )) : <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--app-text-muted)" }}>No recorded sessions</span>;
                        })()}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Middle Column: Timer & Quote */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 24,
                zIndex: 1,
                height: "100%",
                justifyContent: "center",
              }}
            >
              {/* Quote at Top */}
              {!isZenMode && (
                <div
                  className="chrome quote-banner"
                  style={{
                    opacity: isRunning ? 0.05 : 0.8,
                    transition: "opacity 0.8s ease",
                    marginBottom: 10,
                  }}
                >
                  <div>"{currentQuote.text}"</div>
                  <div className="quote-author" style={{ color: accent }}>
                    — {currentQuote.author}
                  </div>
                </div>
              )}

              {/* Mode switch strip */}
              <div className="mode-switch-strip chrome" style={{ opacity: chromeOp }}>
                {Object.entries(MODES).map(([k, { label }]) => (
                  <button
                    key={k}
                    className={`btn-mode ${mode === k ? "active" : ""}`}
                    onClick={() => switchMode(k)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Chronometer Dial */}
              <div className={`chronometer-container ${isZenMode ? "zen-dial" : ""}`}>
                <svg
                  width={dialSize}
                  height={dialSize}
                  className="chronometer-dial"
                  viewBox={`0 0 ${dialSize} ${dialSize}`}
                >
                  {/* Calibrated graduation tick marks (60 minute ticks) */}
                  {Array.from({ length: 60 }).map((_, i) => {
                    const angle = (i * 6) * (Math.PI / 180);
                    const isMajor = i % 5 === 0;
                    const tickLen = isMajor ? (isZenMode ? 10 : 8) : (isZenMode ? 6 : 4);
                    const rOuter = dialRadius + 8;
                    const rInner = rOuter - tickLen;
                    const x1 = dialCenter + rOuter * Math.cos(angle);
                    const y1 = dialCenter + rOuter * Math.sin(angle);
                    const x2 = dialCenter + rInner * Math.cos(angle);
                    const y2 = dialCenter + rInner * Math.sin(angle);
                    return (
                      <line
                        key={i}
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke={isMajor ? "var(--app-text-muted)" : "var(--app-border)"}
                        strokeWidth={isMajor ? 1.5 : 1}
                        opacity={isMajor ? 0.9 : 0.4}
                      />
                    );
                  })}

                  {/* Circular track */}
                  <circle
                    cx={dialCenter}
                    cy={dialCenter}
                    r={R - (isZenMode ? 14 : 10)}
                    fill="none"
                    stroke="var(--app-ring-track)"
                    strokeWidth={isZenMode ? "4" : "3"}
                  />

                  {/* High-precision active progress sweep */}
                  <circle
                    cx={dialCenter}
                    cy={dialCenter}
                    r={R - (isZenMode ? 14 : 10)}
                    fill="none"
                    stroke={accent}
                    strokeWidth={isZenMode ? "4.5" : "3.5"}
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * (R - (isZenMode ? 14 : 10))}
                    strokeDashoffset={2 * Math.PI * (R - (isZenMode ? 14 : 10)) * (1 - progress)}
                    style={{
                      transition: "stroke-dashoffset 1s linear, stroke 0.4s",
                    }}
                  />
                </svg>

                <div className="chronometer-display">
                  <div className="tabular-digits">
                    <span>{mins}</span>
                    <span
                      style={{
                        color: "var(--app-text-muted)",
                        opacity: isRunning ? 0.6 : 0.3,
                        margin: "0 1px",
                      }}
                    >
                      :
                    </span>
                    <span>{secs}</span>
                  </div>
                  <div className="chronometer-status">
                    <span
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: "50%",
                        background: isRunning
                          ? "var(--app-accent)"
                          : "var(--app-text-muted)",
                        boxShadow: isRunning ? "0 0 8px var(--app-accent)" : "none",
                      }}
                    />
                    <span>{MODES[mode].label}</span>
                    <span style={{ color: "var(--app-border-hover)" }}>•</span>
                    <span>CYCLE {pomodoroCount + 1}/4</span>
                  </div>
                </div>
              </div>

              {/* Controls */}
              <div className="timer-controls-row">
                <button
                  className="btn-icon"
                  onClick={resetTimer}
                  aria-label="Reset timer"
                  title="Reset (R)"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                    <path d="M3 3v5h5" />
                  </svg>
                </button>

                <button
                  className="btn-icon"
                  onClick={addFiveMinutes}
                  aria-label="Add five minutes"
                  title="Add 5 min (+5)"
                >
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  >
                    +5
                  </span>
                </button>

                <button
                  className="btn-tactile-primary"
                  onClick={toggleRunning}
                >
                  {isRunning ? "Pause" : timeLeft === settings[MODES[mode].key] * 60 ? "Start" : "Resume"}
                </button>

                <button
                  className="btn-icon"
                  onClick={() =>
                    mode === "work" ? handleSessionEnd(true) : skipBreak()
                  }
                  aria-label={mode === "work" ? "Skip focus session" : "Skip break"}
                  title="Skip (S)"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polygon points="5 4 15 12 5 20 5 4" />
                    <line x1="19" y1="5" x2="19" y2="19" />
                  </svg>
                </button>
              </div>

              {/* Quick Presets */}
              {mode === "work" && !isRunning && (
                <div className="preset-pills-row" style={{ opacity: chromeOp }}>
                  {[15, 25, 45, 60].map((minsVal) => (
                    <button
                      key={minsVal}
                      type="button"
                      className={`preset-pill ${settings.workDuration === minsVal ? "active" : ""}`}
                      onClick={() => {
                        const newSettings = { ...settings, workDuration: minsVal };
                        setSettings(newSettings);
                        setTimeLeft(minsVal * 60);
                        storage.set("settings", JSON.stringify(newSettings));
                      }}
                    >
                      {minsVal}m
                    </button>
                  ))}
                </div>
              )}

              {/* Subject selector */}
              {mode === "work" && (
                <div
                  ref={scrollRef}
                  className={`subj-scroll-container ${isRunning ? "is-running" : ""}`}
                  style={{ opacity: subjectOp, transition: "all 0.6s ease" }}
                >
                  {allSubjects.map((s) => {
                    const isActive = subject === s;
                    if (isRunning && !isActive) return null;
                    return (
                      <button
                        key={s}
                        className={`subj-pill ${isActive ? "active" : ""}`}
                        style={{
                          ...(isActive ? { "--accent-glow": subjectDot(s) + "aa", "--accent-glow-op": subjectDot(s) + "33" } : {}),
                        }}
                        onClick={() => !isRunning && setSubject(s)}
                      >
                        <span className="subj-dot" style={{ background: isActive ? subjectDot(s) : "#2a2a2a" }} />
                        {s}
                      </button>
                    );
                  })}
                </div>
              )}
              {/* Active task badge in Zen mode */}
              {isZenMode && (() => {
                const activeTask = focusTasks.find((t) => !t.completed && t.text.trim());
                if (!activeTask) return null;
                return (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      background: "var(--app-surface)",
                      border: "1px solid var(--app-border)",
                      padding: "6px 16px",
                      borderRadius: 20,
                      maxWidth: 360,
                      marginTop: 4,
                    }}
                  >
                    <span
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: "50%",
                        background: accent,
                        flexShrink: 0,
                      }}
                    />
                    <span
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: 11,
                        color: "var(--app-text-primary)",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {activeTask.text}
                    </span>
                  </div>
                );
              })()}
            </div>

            {/* Right Column: Task List */}
            {!isZenMode && (
              <div className="focus-side-panel chrome" style={{ opacity: chromeOp, width: "100%", maxWidth: 300 }}>
              <div className="hardware-panel" style={{ width: "100%" }}>
                <div className="hardware-panel-header">
                  <span className="hardware-panel-title">
                    <span style={{ width: 6, height: 6, borderRadius: "50%", background: accent }} />
                    FOCUS TASKS
                  </span>
                  <span className="hardware-panel-badge">
                    {focusTasks.filter((t) => t.completed).length}/
                    {focusTasks.filter((t) => t.text.trim()).length || 1}
                  </span>
                </div>
                <div className="task-list-container">
                  {focusTasks.map((task, index) => (
                    <div key={task.id} className="task-item">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={task.completed}
                        aria-label={`Mark ${task.text || "task"} ${task.completed ? "incomplete" : "complete"}`}
                        className={`task-checkbox ${task.completed ? "completed" : ""}`}
                        onClick={() => handleToggleTask(task.id)}
                      >
                        {task.completed && (
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        )}
                      </button>
                      <input
                        className={`task-input ${task.completed ? "completed" : ""}`}
                        placeholder={index === 0 ? "Focus task..." : "Next task..."}
                        value={task.text}
                        onChange={(e) => handleTaskChange(task.id, e.target.value)}
                        onKeyDown={(e) => handleTaskKeyDown(e, task.id, index)}
                      />
                      {focusTasks.length > 1 && (
                        <button
                          className="task-delete"
                          aria-label={`Remove task ${task.text || index + 1}`}
                          onClick={() => handleRemoveTask(task.id)}
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                          </svg>
                        </button>
                      )}
                    </div>
                  ))}
                  {focusTasks.length < 5 && focusTasks[focusTasks.length - 1].text.trim() && (
                    <button
                      onClick={handleAddTask}
                      style={{
                        background: "var(--app-bg)",
                        border: "1px dashed var(--app-border)",
                        color: "var(--app-text-muted)",
                        fontFamily: "var(--font-mono)",
                        fontSize: 10,
                        padding: "7px",
                        borderRadius: 6,
                        cursor: "pointer",
                        marginTop: 4,
                        textAlign: "center",
                      }}
                    >
                      + ADD TASK
                    </button>
                  )}
                </div>
              </div>

              {/* Music Player Card Integrated below tasks */}
              <div className="hardware-panel" style={{ width: "100%", maxWidth: 300, marginTop: 16 }}>
                <div className="hardware-panel-header">
                  <span className="hardware-panel-title">
                    <span
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: "50%",
                        background: isMusicPlaying ? accent : "var(--app-text-muted)",
                        boxShadow: isMusicPlaying ? `0 0 6px ${accent}` : "none",
                      }}
                    />
                    SOUND DECK
                  </span>
                  <div className="sound-vu-meter">
                    {isMusicPlaying ? (
                      [6, 12, 8, 14, 5].map((h, i) => (
                        <div
                          key={i}
                          className="vu-bar"
                          style={{
                            animationDelay: `${i * 0.15}s`,
                            height: h,
                          }}
                        />
                      ))
                    ) : (
                      <span
                        style={{
                          fontFamily: "var(--font-mono)",
                          fontSize: 9,
                          color: "var(--app-text-muted)",
                        }}
                      >
                        OFF
                      </span>
                    )}
                  </div>
                </div>

                <div className="mp-track-info" style={{ padding: "0" }}>
                  <div className="mp-text" style={{ flex: 1, minWidth: 0, overflow: "hidden" }}>
                    <span
                      className={`mp-title ${trackTitle.length > 25 ? "scrolling" : ""}`}
                      style={{
                        fontSize: 11,
                        display: "block",
                        fontFamily: "var(--font-mono)",
                        fontWeight: 600,
                        color: "var(--app-text-primary)",
                      }}
                    >
                      <span className="mp-title-inner">
                        {trackTitle}
                        {trackTitle.length > 25 && <span style={{ paddingLeft: 40 }}>{trackTitle}</span>}
                      </span>
                    </span>
                    <div
                      className="mp-subtitle"
                      style={{
                        fontSize: 9,
                        fontFamily: "var(--font-mono)",
                        color: "var(--app-text-muted)",
                        textTransform: "uppercase",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        marginTop: 2,
                      }}
                    >
                      {trackArtist}
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <div className="mp-vol-row" style={{ gap: 4 }}>
                      <button
                        className="btn-icon"
                        style={{ width: 26, height: 26, padding: 0 }}
                        onClick={() => setMusicVolume((v) => (v > 0 ? 0 : 0.5))}
                        aria-label="Toggle mute"
                      >
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                          {musicVolume === 0 && (
                            <>
                              <line x1="23" y1="9" x2="17" y2="15" />
                              <line x1="17" y1="9" x2="23" y2="15" />
                            </>
                          )}
                        </svg>
                      </button>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.01"
                        className="volume-slider"
                        value={musicVolume}
                        onChange={(e) => setMusicVolume(parseFloat(e.target.value))}
                        aria-label="Volume"
                      />
                    </div>
                    <button
                      className="btn-icon"
                      style={{
                        width: 28,
                        height: 28,
                        background: isMusicPlaying ? accent : "var(--app-bg)",
                        color: isMusicPlaying ? "#fff" : "var(--app-text-muted)",
                        borderColor: isMusicPlaying ? accent : "var(--app-border)",
                      }}
                      onClick={toggleMusic}
                      aria-label={isMusicPlaying ? "Pause music" : "Play music"}
                    >
                      {isMusicPlaying ? (
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
                          <rect x="6" y="4" width="4" height="16" rx="1" />
                          <rect x="14" y="4" width="4" height="16" rx="1" />
                        </svg>
                      ) : (
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
                          <polygon points="6 3 20 12 6 21 6 3" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                {/* Track Selector for local mode */}
                {!isYt && (
                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap", paddingTop: 4 }}>
                    {AMBIANCE_TRACKS.map((t) => (
                      <button
                        key={t.id}
                        className={`preset-pill ${currentTrack.id === t.id ? "active" : ""}`}
                        style={{ fontSize: 9, padding: "3px 8px" }}
                        onClick={() => switchTrack(t)}
                      >
                        {t.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            )}
          </div>
        ) : (
          <>
            <StatsDashboard
              history={history}
              allSubjects={allSubjects}
              subjectDot={subjectDot}
              onClearAllData={isClearingData ? null : clearAllData}
              onClearToday={isClearingData ? null : clearTodayData}
              onExportAll={exportAllHistory}
            />
            {/* Mini music player shown at bottom of Stats view when music is active */}
            {hasMusicActive && (
              <MiniMusicPlayer
                accent={accent}
                isYt={isYt}
                isMusicPlaying={isMusicPlaying}
                trackTitle={trackTitle}
                trackArtist={trackArtist}
                currentTimeSec={currentTimeSec}
                durationSec={durationSec}
                musicVolume={musicVolume}
                toggleMusic={toggleMusic}
                seekMusic={seekMusic}
                setMusicVolume={setMusicVolume}
                fmtTime={fmtTime}
                isLoading={isLoading}
                ytNextTrack={ytNextTrack}
                ytPrevTrack={ytPrevTrack}
              />
            )}
          </>
        )}
      </div>

      {/* ── Settings drawer ── */}
      <div className={`settings-drawer ${showSettings ? "open" : ""}`}>
        <button
          className="btn-icon"
          style={{ position: "absolute", top: 16, right: 16, color: "#333" }}
          onClick={closeSettings}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        {/* Durations */}
        <span className="s-label">Durations</span>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span className="s-hint">Quick presets</span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            <button
              className="s-add-btn"
              onClick={() =>
                applyPreset({
                  workDuration: 25,
                  shortBreak: 5,
                  longBreak: 15,
                })
              }
            >
              25 / 5 / 15
            </button>
            <button
              className="s-add-btn"
              onClick={() =>
                applyPreset({
                  workDuration: 50,
                  shortBreak: 10,
                  longBreak: 20,
                })
              }
            >
              50 / 10 / 20
            </button>
            <button
              className="s-add-btn"
              onClick={() =>
                applyPreset({
                  workDuration: 15,
                  shortBreak: 3,
                  longBreak: 10,
                })
              }
            >
              15 / 3 / 10
            </button>
          </div>
        </div>
        {[
          { label: "Focus", key: "workDuration" },
          { label: "Short Break", key: "shortBreak" },
          { label: "Long Break", key: "longBreak" },
        ].map(({ label, key }) => (
          <div key={key} className="s-row">
            <span className="s-name">{label}</span>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <input
                className="s-input"
                type="number"
                min={1}
                max={120}
                value={settingsInput[key]}
                onChange={(e) =>
                  setSettingsInput((s) => ({ ...s, [key]: e.target.value }))
                }
                onFocus={(e) => (e.target.style.borderColor = accent)}
                onBlur={(e) => (e.target.style.borderColor = "#1c1c1c")}
              />
              <span style={{ fontSize: 10, color: "#2e2e2e" }}>min</span>
            </div>
          </div>
        ))}

        <hr className="s-divider" />

        {/* Subjects */}
        <span className="s-label">Subjects</span>

        <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
          {DEFAULT_SUBJECTS.map((s) => (
            <div key={s} className="s-subj-default">
              <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span
                  style={{
                    width: 5,
                    height: 5,
                    borderRadius: "50%",
                    background: subjectDot(s),
                    display: "inline-block",
                  }}
                />
                {s}
              </span>
            </div>
          ))}
        </div>

        {(settingsInput.customSubjects || []).length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            {(settingsInput.customSubjects || []).map((s) => (
              <div key={s} className="s-subj-tag">
                <span
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 11,
                    color: "#444",
                  }}
                >
                  <span
                    style={{
                      width: 5,
                      height: 5,
                      borderRadius: "50%",
                      background:
                        SUBJECT_DOTS[
                          (DEFAULT_SUBJECTS.length +
                            (settingsInput.customSubjects || []).indexOf(s)) %
                            SUBJECT_DOTS.length
                        ],
                      display: "inline-block",
                    }}
                  />
                  {s}
                </span>
                <button
                  className="s-subj-remove"
                  onClick={() => removeCustomSubject(s)}
                >
                  <svg
                    width="11"
                    height="11"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  >
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}

        <div style={{ display: "flex", gap: 6 }}>
          <input
            className="s-text-input"
            placeholder="Add subject..."
            value={newSubjectInput}
            onChange={(e) => setNewSubjectInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addCustomSubject(false)}
            maxLength={30}
          />
          <button className="s-add-btn" onClick={() => addCustomSubject(false)}>
            Add
          </button>
        </div>
        {allSubjects.length >= 20 && (
          <div className="s-error">Maximum 20 subjects reached</div>
        )}

        <hr className="s-divider" />

        {/* Options */}
        <span className="s-label">Options</span>
        <div className="s-row">
          <div>
            <div className="s-name">Clock tick</div>
            <div className="s-hint">Subtle tick every second</div>
          </div>
          <button
            className="toggle"
            style={{ background: settingsInput.tickSound ? accent : "#1a1a1a" }}
            onClick={() =>
              setSettingsInput((s) => ({ ...s, tickSound: !s.tickSound }))
            }
          >
            <div
              className="toggle-knob"
              style={{ left: settingsInput.tickSound ? "16px" : "2px" }}
            />
          </button>
        </div>

        <div className="s-row">
          <div>
            <div className="s-name">Auto-start</div>
            <div className="s-hint">Automatically start next session</div>
          </div>
          <button
            className="toggle"
            style={{ background: settingsInput.autoStart ? accent : "#1a1a1a" }}
            onClick={() =>
              setSettingsInput((s) => ({ ...s, autoStart: !s.autoStart }))
            }
          >
            <div
              className="toggle-knob"
              style={{ left: settingsInput.autoStart ? "16px" : "2px" }}
            />
          </button>
        </div>

        <div className="s-row">
          <div>
            <div className="s-name">Auto-play Music</div>
            <div className="s-hint">Start music when focus begins</div>
          </div>
          <button
            className="toggle"
            style={{
              background: settingsInput.autoPlayMusic ? accent : "#1a1a1a",
            }}
            onClick={() =>
              setSettingsInput((s) => ({
                ...s,
                autoPlayMusic: !s.autoPlayMusic,
              }))
            }
          >
            <div
              className="toggle-knob"
              style={{ left: settingsInput.autoPlayMusic ? "16px" : "2px" }}
            />
          </button>
        </div>

        {/* Notifications */}
        <div className="s-row">
          <div>
            <div className="s-name">Desktop Notifications</div>
            <div className="s-hint">
              {isNotificationSupported()
                ? getNotificationPermission() === "granted"
                  ? "Alerts on session completion"
                  : "Requires browser permission"
                : "Not supported in this browser"}
            </div>
          </div>
          <button
            className="toggle"
            style={{
              background: settingsInput.notificationsEnabled ? accent : "#1a1a1a",
            }}
            onClick={handleToggleNotifications}
            disabled={!isNotificationSupported()}
            aria-label="Toggle notifications"
          >
            <div
              className="toggle-knob"
              style={{
                left: settingsInput.notificationsEnabled ? "16px" : "2px",
              }}
            />
          </button>
        </div>

        {/* Completion Sound Preset */}
        <div className="s-row">
          <div>
            <div className="s-name">Completion Sound</div>
            <div className="s-hint">Sound when timer reaches zero</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <select
              value={settingsInput.alertSound || "chime"}
              onChange={(e) =>
                setSettingsInput((s) => ({ ...s, alertSound: e.target.value }))
              }
              style={{
                background: "#141414",
                border: "1px solid #222",
                color: "#d8d8d8",
                fontSize: 11,
                padding: "4px 8px",
                borderRadius: 4,
                outline: "none",
              }}
            >
              {SOUND_PROFILES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn-icon chrome"
              onClick={() => previewAlertSound(settingsInput.alertSound || "chime")}
              style={{ opacity: 1, color: accent }}
              title="Test sound"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
            </button>
          </div>
        </div>

        {/* Accent Theme */}
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div className="s-name">Color Theme</div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {Object.values(THEMES).map((th) => {
              const isSelected = (settingsInput.theme || "amber") === th.id;
              return (
                <button
                  key={th.id}
                  type="button"
                  onClick={() =>
                    setSettingsInput((s) => ({ ...s, theme: th.id }))
                  }
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    background: isSelected ? "#1c1c1c" : "#0c0c0c",
                    border: `1px solid ${isSelected ? th.color : "#1f1f1f"}`,
                    padding: "4px 8px",
                    borderRadius: 6,
                    cursor: "pointer",
                    color: isSelected ? "#e0e0e0" : "#666",
                    fontSize: 10,
                    transition: "all 0.2s ease",
                  }}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      background: th.color,
                    }}
                  />
                  {th.name}
                </button>
              );
            })}
          </div>
        </div>

        <hr className="s-divider" />

        {/* Music Source */}
        <span className="s-label">Music Source</span>
        <div
          style={{
            display: "flex",
            background: "#080808",
            borderRadius: 4,
            padding: 2,
            border: "1px solid #1c1c1c",
          }}
        >
          <button
            onClick={() =>
              setSettingsInput((s) => ({ ...s, musicSource: "local" }))
            }
            style={{
              flex: 1,
              border: "none",
              padding: "6px",
              borderRadius: 3,
              fontSize: 9,
              fontWeight: 700,
              cursor: "pointer",
              background:
                settingsInput.musicSource === "local"
                  ? "#1a1a1a"
                  : "transparent",
              color: settingsInput.musicSource === "local" ? "#d8d8d8" : "#333",
              transition: "all 0.2s",
            }}
          >
            AMBIANCE
          </button>
          <button
            onClick={() =>
              setSettingsInput((s) => ({ ...s, musicSource: "youtube" }))
            }
            style={{
              flex: 1,
              border: "none",
              padding: "6px",
              borderRadius: 3,
              fontSize: 9,
              fontWeight: 700,
              cursor: "pointer",
              background:
                settingsInput.musicSource === "youtube"
                  ? "#1a1a1a"
                  : "transparent",
              color:
                settingsInput.musicSource === "youtube" ? "#d8d8d8" : "#333",
              transition: "all 0.2s",
            }}
          >
            YOUTUBE
          </button>
        </div>

        {settingsInput.musicSource === "youtube" && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 8,
              animation: "fadeUp 0.2s ease",
            }}
          >
            <span className="s-name">YouTube URL / ID</span>
            <input
              className="s-text-input"
              value={settingsInput.youtubeUrl}
              onChange={(e) => {
                setSettingsInput((s) => ({ ...s, youtubeUrl: e.target.value }));
                setYtUrlError("");
              }}
              placeholder="Paste URL or ID..."
            />
            {ytUrlError && <div className="s-error">{ytUrlError}</div>}
            <div className="s-hint" style={{ fontSize: 8 }}>
              Supports Videos & Playlists. Use playlist URLs for prev/next
              controls.
            </div>
          </div>
        )}

        <button
          className="btn-primary"
          onClick={saveSettings}
          style={{
            background: accent,
            color: "#080808",
            padding: "10px 18px",
            marginTop: 4,
          }}
        >
          Save
        </button>

        <div
          style={{
            marginTop: "auto",
            paddingTop: 16,
            borderTop: "1px solid #141414",
          }}
        >
          <div
            style={{
              fontSize: 10,
              color: "#282828",
              lineHeight: 1.9,
              letterSpacing: "0.04em",
            }}
          >
            Long break every 4 sessions.
            <br />
            Sessions saved automatically.
            <br />
            Stop timer to switch modes.
            <br />
            Music persists across tabs.
          </div>
        </div>
      </div>

      {showSettings && (
        <div
          onClick={closeSettings}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 99,
            background: "rgba(0,0,0,0.55)",
          }}
        />
      )}

      {/* ── Confirm Modal ── */}
      {confirmConfig && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.85)",
            backdropFilter: "blur(4px)",
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
            animation: "fadeUp 0.2s ease",
          }}
        >
          <div
            style={{
              background: "#0d0d0d",
              border: "1px solid #1c1c1c",
              borderRadius: 8,
              padding: 24,
              maxWidth: 320,
              width: "100%",
              display: "flex",
              flexDirection: "column",
              gap: 20,
            }}
          >
            <div
              style={{
                fontSize: 12,
                color: "#888",
                lineHeight: 1.6,
                letterSpacing: "0.02em",
              }}
            >
              {confirmConfig.message}
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button
                className="btn-stats-tab"
                style={{ flex: 1, padding: "10px" }}
                onClick={() => setConfirmConfig(null)}
              >
                Cancel
              </button>
              <button
                className="btn-primary"
                style={{
                  flex: 1,
                  background: accent,
                  color: "#080808",
                  padding: "10px",
                }}
                onClick={() => {
                  confirmConfig.onConfirm();
                  setConfirmConfig(null);
                }}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Keyboard Shortcuts Modal ── */}
      {showShortcuts && (
        <div
          onClick={() => setShowShortcuts(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.8)",
            backdropFilter: "blur(6px)",
            WebkitBackdropFilter: "blur(6px)",
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
            animation: "fadeUp 0.2s ease",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "var(--app-surface)",
              border: "1px solid var(--app-border)",
              borderRadius: 12,
              padding: 24,
              maxWidth: 360,
              width: "100%",
              display: "flex",
              flexDirection: "column",
              gap: 16,
              boxShadow: "0 8px 32px rgba(0,0,0,0.7)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: "var(--app-text-primary)",
                  letterSpacing: "0.08em",
                }}
              >
                KEYBOARD SHORTCUTS
              </div>
              <button
                onClick={() => setShowShortcuts(false)}
                className="btn-icon"
                style={{ color: "var(--app-text-muted)" }}
                aria-label="Close shortcuts"
              >
                ✕
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {[
                { key: "Space", desc: "Start / Pause timer" },
                { key: "R", desc: "Reset current timer" },
                { key: "S", desc: "Skip session / break" },
                { key: "M", desc: "Toggle background music" },
                { key: "Z", desc: "Toggle Zen desk clock mode" },
                { key: "T", desc: "Cycle color theme palette" },
                { key: "?", desc: "Toggle shortcuts help" },
                { key: "Esc", desc: "Close modal / exit Zen mode" },
              ].map((item) => (
                <div
                  key={item.key}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "6px 0",
                    borderBottom: "1px solid var(--app-border)",
                  }}
                >
                  <span style={{ fontSize: 11, color: "var(--app-text-secondary)" }}>{item.desc}</span>
                  <kbd className="kbd-badge">{item.key}</kbd>
                </div>
              ))}
            </div>
            <div
              style={{
                fontSize: 9,
                color: "var(--app-text-muted)",
                textAlign: "center",
                marginTop: 4,
              }}
            >
              Shortcuts are inactive while typing in inputs
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
