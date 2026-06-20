import { create } from 'zustand';

export type HotspotId = 'pc' | 'suitcase' | 'bookshelf' | 'door' | 'arcade';

interface HubState {
  hovered: HotspotId | null;
  tooltip: { label: string; x: number; y: number } | null;
  muted: boolean;
  setHovered: (id: HotspotId | null) => void;
  setTooltip: (tooltip: HubState['tooltip']) => void;
  toggleMuted: () => void;
}

export const useHubStore = create<HubState>((set) => ({
  hovered: null,
  tooltip: null,
  muted: false,
  setHovered: (id) => set({ hovered: id }),
  setTooltip: (tooltip) => set({ tooltip }),
  toggleMuted: () => set((s) => ({ muted: !s.muted })),
}));
