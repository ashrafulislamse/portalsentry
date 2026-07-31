"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CHAOS_EVENTS } from "@/lib/data";
import type { ChaosEventType } from "@/lib/types";

export interface ChaosLogEntry {
  id: string;
  type: ChaosEventType;
  label: string;
  description: string;
  ts: number; // ms since start
}

export interface ChaosState {
  running: boolean;
  modeOn: boolean;
  // visual mutation flags
  submitMoved: boolean;
  memberIdLabel: "Member ID" | "Subscriber Number";
  modalOpen: boolean;
  serviceDateHidden: boolean;
  providerOrder: "normal" | "shuffled";
  memberIdFormat: "normal" | "hyphenated";
  cookieBannerOpen: boolean;
  slowLoading: boolean;
  log: ChaosLogEntry[];
}

const initialState: ChaosState = {
  running: false,
  modeOn: true,
  submitMoved: false,
  memberIdLabel: "Member ID",
  modalOpen: false,
  serviceDateHidden: false,
  providerOrder: "normal",
  memberIdFormat: "normal",
  cookieBannerOpen: false,
  slowLoading: false,
  log: [],
};

let logCounter = 0;

export function useChaosEngine() {
  const [state, setState] = useState<ChaosState>(initialState);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const startTime = useRef<number>(0);

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  const applyEvent = useCallback((type: ChaosEventType) => {
    const meta = CHAOS_EVENTS.find((e) => e.type === type)!;
    setState((s) => {
      const entry: ChaosLogEntry = {
        id: `chaos-${++logCounter}`,
        type,
        label: meta.label,
        description: meta.description,
        ts: Date.now() - startTime.current,
      };
      const next: ChaosState = { ...s, log: [...s.log, entry] };
      switch (type) {
        case "move_submit":
          next.submitMoved = true;
          break;
        case "label_change":
          next.memberIdLabel = "Subscriber Number";
          break;
        case "modal_interruption":
          next.modalOpen = true;
          break;
        case "hide_field":
          next.serviceDateHidden = true;
          break;
        case "dropdown_shuffle":
          next.providerOrder = "shuffled";
          break;
        case "validation_surprise":
          next.memberIdFormat = "hyphenated";
          break;
        case "cookie_banner":
          next.cookieBannerOpen = true;
          break;
        case "slow_loading":
          next.slowLoading = true;
          break;
      }
      return next;
    });
  }, []);

  const start = useCallback(() => {
    clearTimers();
    setState((s) => ({ ...initialState, modeOn: s.modeOn, log: [] }));
    startTime.current = Date.now();
    setState((s) => ({ ...s, running: true }));
    if (!state.modeOn) return;
    // schedule each event at its triggerAt (seconds)
    for (const ev of CHAOS_EVENTS) {
      const t = setTimeout(() => applyEvent(ev.type), ev.triggerAt * 1000);
      timers.current.push(t);
    }
  }, [applyEvent, clearTimers, state.modeOn]);

  const stop = useCallback(() => {
    clearTimers();
    setState((s) => ({ ...s, running: false }));
  }, [clearTimers]);

  const reset = useCallback(() => {
    clearTimers();
    setState(initialState);
  }, [clearTimers]);

  const toggleMode = useCallback(() => {
    setState((s) => ({ ...s, modeOn: !s.modeOn }));
  }, []);

  const dismissModal = useCallback(() => {
    setState((s) => ({ ...s, modalOpen: false }));
  }, []);

  const dismissCookieBanner = useCallback(() => {
    setState((s) => ({ ...s, cookieBannerOpen: false }));
  }, []);

  const dismissSlowLoading = useCallback(() => {
    setState((s) => ({ ...s, slowLoading: false }));
  }, []);

  const fireManual = useCallback(
    (type: ChaosEventType) => {
      if (startTime.current === 0) startTime.current = Date.now();
      applyEvent(type);
    },
    [applyEvent],
  );

  useEffect(() => () => clearTimers(), [clearTimers]);

  // Expose chaos state to the DOM so the live Coasty loop (Playwright) can read it
  // via page.evaluate. This lets Mission Control's chaos feed mirror portal events.
  useEffect(() => {
    const el = document.documentElement;
    el.setAttribute("data-chaos-count", String(state.log.length));
    el.setAttribute(
      "data-chaos-log-entries",
      JSON.stringify(state.log.map((e) => ({ type: e.type, label: e.label, description: e.description }))),
    );
  }, [state.log]);

  return { state, start, stop, reset, toggleMode, dismissModal, dismissCookieBanner, dismissSlowLoading, fireManual, applyEvent };
}
