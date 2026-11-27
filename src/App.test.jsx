import React from "react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import App, { THEMES } from "./App.jsx";

describe("PomodoroApp enhancements", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("exports themes and defaults to amber", () => {
    expect(THEMES).toBeDefined();
    expect(THEMES.amber).toBeDefined();
    expect(THEMES.emerald).toBeDefined();
    expect(THEMES.cyberpunk).toBeDefined();
    expect(THEMES.rose).toBeDefined();
    expect(THEMES.indigo).toBeDefined();
  });

  it("renders app title and control elements once loaded", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.getByText("Pomodoro")).toBeInTheDocument();
    });
    expect(screen.getByLabelText("Settings")).toBeInTheDocument();
    expect(screen.getByLabelText("Keyboard shortcuts")).toBeInTheDocument();
  });

  it("opens keyboard shortcuts modal with full shortcuts including Zen and Theme", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.getByLabelText("Keyboard shortcuts")).toBeInTheDocument();
    });
    const shortcutsBtn = screen.getByLabelText("Keyboard shortcuts");
    fireEvent.click(shortcutsBtn);

    expect(screen.getByText("KEYBOARD SHORTCUTS")).toBeInTheDocument();
    expect(screen.getByText("Start / Pause timer")).toBeInTheDocument();
    expect(screen.getByText("Reset current timer")).toBeInTheDocument();
    expect(screen.getByText("Toggle Zen desk clock mode")).toBeInTheDocument();
    expect(screen.getByText("Cycle color theme palette")).toBeInTheDocument();

    const closeBtn = screen.getByLabelText("Close shortcuts");
    fireEvent.click(closeBtn);
    await waitFor(() => {
      expect(screen.queryByText("KEYBOARD SHORTCUTS")).not.toBeInTheDocument();
    });
  });

  it("cycles theme when clicking quick theme button in header", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.getByLabelText(/Current theme: Studio Signal/)).toBeInTheDocument();
    });
    const themeBtn = screen.getByLabelText(/Current theme: Studio Signal/);
    fireEvent.click(themeBtn);

    await waitFor(() => {
      expect(screen.getByLabelText(/Current theme: Nordic Spruce/)).toBeInTheDocument();
    });
  });

  it("toggles Zen focus desk clock mode and exit pill", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.getByLabelText("Enter Zen Mode")).toBeInTheDocument();
    });

    const zenBtn = screen.getByLabelText("Enter Zen Mode");
    fireEvent.click(zenBtn);

    // Zen exit pill appears
    await waitFor(() => {
      expect(screen.getByText("EXIT ZEN (ESC)")).toBeInTheDocument();
    });

    // Side panel titles are hidden in Zen mode
    expect(screen.queryByText("PERFORMANCE")).not.toBeInTheDocument();

    // Clicking exit pill exits Zen mode
    const exitBtn = screen.getByText("EXIT ZEN (ESC)");
    fireEvent.click(exitBtn);

    await waitFor(() => {
      expect(screen.getByText("PERFORMANCE")).toBeInTheDocument();
      expect(screen.queryByText("EXIT ZEN (ESC)")).not.toBeInTheDocument();
    });
  });

  it("switches cleanly to Stats view with overview metrics", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.getByText("Stats")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Stats"));

    await waitFor(() => {
      expect(screen.getByText("Overview")).toBeInTheDocument();
      expect(screen.getByText("Export CSV")).toBeInTheDocument();
    });
  });

  it("renders quick presets when in focus mode", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.getByText("15m")).toBeInTheDocument();
    });
    expect(screen.getByText("25m")).toBeInTheDocument();
    expect(screen.getByText("45m")).toBeInTheDocument();
    expect(screen.getByText("60m")).toBeInTheDocument();
  });
});
