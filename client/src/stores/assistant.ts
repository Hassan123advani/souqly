import { create } from 'zustand';

/** Lets any part of the app open the Souqly Assistant, optionally with a question to send right away. */
type AssistantUi = {
  open: boolean;
  /** A question to send as soon as the panel opens (consumed by the widget). */
  pending: string | null;
  setOpen: (open: boolean) => void;
  ask: (question: string) => void;
  takePending: () => string | null;
  /** Bumped when the signed-in user changes; the widget then drops its conversation. */
  epoch: number;
  /** Forget every stored conversation (logout / another account signs in on a shared device). */
  resetHistory: () => void;
};

export const useAssistantUi = create<AssistantUi>()((set, get) => ({
  open: false,
  pending: null,
  setOpen: (open) => set({ open }),
  ask: (question) => set({ open: true, pending: question.trim() || null }),
  epoch: 0,
  resetHistory: () => {
    try {
      for (const scope of ['buyer', 'seller', 'admin']) sessionStorage.removeItem(`souqly-assistant-${scope}`);
    } catch {
      /* storage unavailable */
    }
    set((s) => ({ epoch: s.epoch + 1, open: false, pending: null }));
  },
  takePending: () => {
    const p = get().pending;
    if (p) set({ pending: null });
    return p;
  },
}));
