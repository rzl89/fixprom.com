import { create } from 'zustand';

export type BridgeTargetSlot = 'product' | 'model' | 'cover';

export interface StudioToolReturnContext {
  source: 'studio' | 'prompt-desk';
  categoryId: string;
  categoryName: string;
  targetSlot: BridgeTargetSlot;
  brief?: string;
  productBrandName?: string;
  isFashion3qv?: boolean;
}

export interface StudioTransferredAsset {
  dataUrl: string;
  fileName: string;
  categoryId: string;
  targetSlot: BridgeTargetSlot;
  toolTitle: string;
  isFashion3qv?: boolean;
  promptUsed?: string;
}

interface StudioBridgeState {
  returnContext: StudioToolReturnContext | null;
  transferredAsset: StudioTransferredAsset | null;
  startToolFromStudio: (ctx: StudioToolReturnContext) => void;
  completeToolToStudio: (asset: StudioTransferredAsset) => void;
  consumeTransferredAsset: () => StudioTransferredAsset | null;
  clearReturnContext: () => void;
}

export const useStudioBridgeStore = create<StudioBridgeState>((set, get) => ({
  returnContext: null,
  transferredAsset: null,

  startToolFromStudio: (ctx) => {
    set({ returnContext: ctx });
  },

  completeToolToStudio: (asset) => {
    set({
      transferredAsset: asset,
      returnContext: null,
    });
  },

  consumeTransferredAsset: () => {
    const current = get().transferredAsset;
    if (current) {
      set({ transferredAsset: null });
    }
    return current;
  },

  clearReturnContext: () => {
    set({ returnContext: null });
  },
}));
