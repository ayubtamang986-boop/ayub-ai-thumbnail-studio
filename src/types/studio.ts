export type ThumbnailStyleId =
  | 'dark-documentary'
  | 'horror-mystery'
  | 'gaming'
  | 'cinematic'
  | 'viral-mrbeast'
  | 'sad-emotional';

export type ThumbnailFontId = 'barlow' | 'anton' | 'oswald' | 'outfit';

export type TextAlignPosition = 'left' | 'center' | 'right';

export type PhotoBlendMode = 'cinematic-blend' | 'framed-glow' | 'spotlight-cut';

export type VariationLayoutId =
  | 'hero-right'
  | 'center-power'
  | 'dramatic-left'
  | 'neon-split';

export interface ThumbnailStylePreset {
  id: ThumbnailStyleId;
  name: string;
  tagline: string;
  backdropUrl: string;
  primaryAccent: string;
  secondaryAccent: string;
  defaultHeadlineColor: string;
  defaultHighlightColor: string;
  defaultSubtext: string;
  defaultFont: ThumbnailFontId;
  canvasFilter: string;
  tintOverlay: string;
  vignetteStrength: number;
  maskLeftEdge?: boolean;
  exampleHeadline: string;
  exampleTitle: string;
}

export interface TextOverlayConfig {
  headline: string;
  subtext: string;
  fontId: ThumbnailFontId;
  fontSize: number; // px at 1280x720 scale (e.g. 92 - 156)
  textColor: string;
  highlightColor: string;
  strokeWidth: number; // 0 - 18
  glowIntensity: number; // 0 - 40
  position: TextAlignPosition;
  uppercase: boolean;
  showSubtext: boolean;
  photoScale: number; // 0.8 - 1.6
  photoOffsetX: number; // -200 - 200
  photoOffsetY: number; // -150 - 150
  photoBlend: PhotoBlendMode;
  vignette: number; // 0.2 - 0.95
  contrastBoost: number; // 0.85 - 1.35
}

export interface ThumbnailVariation {
  id: string;
  variationIndex: number;
  label: string;
  layoutId: VariationLayoutId;
  source: 'ai' | 'local';
  styleId: ThumbnailStyleId;
  backdropUrl: string; // AI generated data URL or style plate URL
  photoDataUrl: string | null; // Optional user uploaded portrait (null if AI already integrated)
  previewDataUrl: string; // Rendered 1280x720 data URL for instant preview
  config: TextOverlayConfig;
  videoTitle: string;
  createdAt: number;
}

export interface SavedThumbnailRecord {
  id: string;
  videoTitle: string;
  headline: string;
  styleName: string;
  styleId: ThumbnailStyleId;
  source: 'ai' | 'local';
  previewDataUrl: string; // Compressed JPEG/PNG preview for localStorage efficiency
  createdAt: number;
}

export interface HookSuggestion {
  headline: string;
  subtext: string;
  note: string;
}
