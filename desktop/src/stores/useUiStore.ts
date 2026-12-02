import { create } from "zustand";
import type { OverlayKind } from "../types";

interface UiStore {
  sourceMode: boolean;
  focusMode: boolean;
  typewriterMode: boolean;
  overlay: OverlayKind | null;
  setSourceMode: (enabled: boolean) => void;
  toggleSourceMode: () => void;
  toggleFocusMode: () => void;
  toggleTypewriterMode: () => void;
  openOverlay: (overlay: OverlayKind) => void;
  closeOverlay: () => void;
}

export const useUiStore = create<UiStore>(set => ({
  sourceMode: false,
  focusMode: false,
  typewriterMode: false,
  overlay: null,

  setSourceMode(enabled) {
    set({ sourceMode: enabled });
  },

  toggleSourceMode() {
    set(state => ({ sourceMode: !state.sourceMode }));
  },

  toggleFocusMode() {
    set(state => ({ focusMode: !state.focusMode }));
  },

  toggleTypewriterMode() {
    set(state => ({ typewriterMode: !state.typewriterMode }));
  },

  openOverlay(overlay) {
    set({ overlay });
  },

  closeOverlay() {
    set({ overlay: null });
  }
}));
