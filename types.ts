export enum BackgroundType {
  IMAGE = 'IMAGE',
  VIDEO = 'VIDEO',
  COLOR = 'COLOR'
}

export type BlendMode = 'HUMAN' | 'AVATAR_OVERLAY' | 'HOLO_SKIN';

export interface BackgroundAsset {
  id: string;
  type: BackgroundType;
  url: string;
  thumbnailUrl?: string; // For videos
  prompt: string;
  createdAt: number;
}

export interface AppState {
  isSegmentationEnabled: boolean;
  backgroundBlurAmount: number;
  currentBackground: BackgroundAsset | null;
  assets: BackgroundAsset[];
  blendMode: BlendMode;
  isDirectorMode: boolean;
}

declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }
}