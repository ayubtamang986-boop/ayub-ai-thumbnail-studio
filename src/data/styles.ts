import type { ThumbnailFontId, ThumbnailStylePreset, VariationLayoutId } from '../types/studio';

export const THUMBNAIL_STYLES: ThumbnailStylePreset[] = [
  {
    id: 'dark-documentary',
    name: 'Dark Documentary',
    tagline: 'Deep shadows · Case-file spotlight',
    backdropUrl: '/src/assets/images/style_dark_documentary_1798231034165.jpg',
    primaryAccent: '#3B82F6',
    secondaryAccent: '#6366F1',
    defaultHeadlineColor: '#F8FAFC',
    defaultHighlightColor: '#60A5FA',
    defaultSubtext: 'UNTOLD TRUTH',
    defaultFont: 'barlow',
    canvasFilter: 'contrast(1.14) saturate(0.88) brightness(0.92)',
    tintOverlay: 'rgba(15, 23, 42, 0.34)',
    vignetteStrength: 0.72,
    maskLeftEdge: true,
    exampleHeadline: 'THE HIDDEN FILE',
    exampleTitle: 'The Unsolved Disappearance Nobody Ever Explained',
  },
  {
    id: 'horror-mystery',
    name: 'Horror Mystery',
    tagline: 'Eerie fog · Violet moonlit depth',
    backdropUrl: '/src/assets/images/style_horror_mystery_1798231035287.jpg',
    primaryAccent: '#8B5CF6',
    secondaryAccent: '#38BDF8',
    defaultHeadlineColor: '#F8FAFC',
    defaultHighlightColor: '#A78BFA',
    defaultSubtext: 'DO NOT WATCH ALONE',
    defaultFont: 'oswald',
    canvasFilter: 'contrast(1.18) saturate(0.92) brightness(0.88)',
    tintOverlay: 'rgba(46, 16, 101, 0.22)',
    vignetteStrength: 0.82,
    exampleHeadline: '3AM FOOTAGE',
    exampleTitle: 'What Cameras Captured Inside The Abandoned Hallway',
  },
  {
    id: 'gaming',
    name: 'Gaming',
    tagline: 'Neon arena · High-impact glow',
    backdropUrl: '/src/assets/images/style_gaming_1798231034481.jpg',
    primaryAccent: '#A855F7',
    secondaryAccent: '#3B82F6',
    defaultHeadlineColor: '#FFFFFF',
    defaultHighlightColor: '#38BDF8',
    defaultSubtext: 'WORLD RECORD RUN',
    defaultFont: 'anton',
    canvasFilter: 'contrast(1.16) saturate(1.22) brightness(0.96)',
    tintOverlay: 'rgba(76, 29, 149, 0.16)',
    vignetteStrength: 0.58,
    exampleHeadline: 'IMPOSSIBLE WIN',
    exampleTitle: 'I Broke The Hardest Level In Under 60 Seconds',
  },
  {
    id: 'cinematic',
    name: 'Cinematic',
    tagline: 'Blockbuster scale · Storm horizon',
    backdropUrl: '/src/assets/images/style_cinematic_1798231036464.jpg',
    primaryAccent: '#6366F1',
    secondaryAccent: '#3B82F6',
    defaultHeadlineColor: '#FFFFFF',
    defaultHighlightColor: '#93C5FD',
    defaultSubtext: 'THE FINAL CHAPTER',
    defaultFont: 'barlow',
    canvasFilter: 'contrast(1.14) saturate(1.1) brightness(0.96)',
    tintOverlay: 'rgba(30, 27, 75, 0.2)',
    vignetteStrength: 0.64,
    exampleHeadline: 'BEYOND LIMITS',
    exampleTitle: 'Climbing Above The Clouds At Minus Thirty Degrees',
  },
  {
    id: 'viral-mrbeast',
    name: 'Viral MrBeast Style',
    tagline: 'Explosive rays · Mobile feed pop',
    backdropUrl: '/src/assets/images/style_viral_mrbeast_1798231034223.jpg',
    primaryAccent: '#2563EB',
    secondaryAccent: '#C084FC',
    defaultHeadlineColor: '#FFFFFF',
    defaultHighlightColor: '#FDE047',
    defaultSubtext: 'INSANE CHALLENGE',
    defaultFont: 'anton',
    canvasFilter: 'contrast(1.18) saturate(1.28) brightness(1.0)',
    tintOverlay: 'rgba(37, 99, 235, 0.08)',
    vignetteStrength: 0.45,
    exampleHeadline: '$10,000 LAST ONE',
    exampleTitle: 'Last Creator To Leave The Neon Arena Wins $10,000',
  },
  {
    id: 'sad-emotional',
    name: 'Sad Emotional',
    tagline: 'Rainy bokeh · Quiet indigo tone',
    backdropUrl: '/src/assets/images/style_sad_emotional_1798231035855.jpg',
    primaryAccent: '#60A5FA',
    secondaryAccent: '#8B5CF6',
    defaultHeadlineColor: '#F1F5F9',
    defaultHighlightColor: '#C4B5FD',
    defaultSubtext: 'MY HONEST STORY',
    defaultFont: 'outfit',
    canvasFilter: 'contrast(1.08) saturate(0.84) brightness(0.9)',
    tintOverlay: 'rgba(15, 23, 42, 0.28)',
    vignetteStrength: 0.72,
    exampleHeadline: 'I ALMOST QUIT',
    exampleTitle: 'Why I Disappeared From YouTube For An Entire Year',
  },
];

export const VARIATION_RECIPES: Array<{
  layoutId: VariationLayoutId;
  label: string;
  description: string;
  defaultPosition: 'left' | 'center' | 'right';
}> = [
  {
    layoutId: 'hero-right',
    label: 'Hero Right + Bold Left',
    description: 'Clean high-contrast left headline paired with glowing subject right',
    defaultPosition: 'left',
  },
  {
    layoutId: 'center-power',
    label: 'Centered Power Frame',
    description: 'Monumental center framing with neon halo aura and lower title',
    defaultPosition: 'center',
  },
  {
    layoutId: 'dramatic-left',
    label: 'Dramatic Close-Up Left',
    description: 'Left portrait focus with bold stacked headline anchored right',
    defaultPosition: 'right',
  },
  {
    layoutId: 'neon-split',
    label: 'Neon Split Diagonal',
    description: 'Electric diagonal split framing with crisp rim border contrast',
    defaultPosition: 'left',
  },
];

export const FONT_OPTIONS: Array<{
  id: ThumbnailFontId;
  label: string;
  cssFamily: string;
  weight: string;
  tracking: number;
}> = [
  {
    id: 'barlow',
    label: 'Barlow Bold',
    cssFamily: '"Barlow Condensed", "Oswald", sans-serif',
    weight: '900',
    tracking: 1.5,
  },
  {
    id: 'anton',
    label: 'Anton Impact',
    cssFamily: '"Anton", "Oswald", sans-serif',
    weight: '400',
    tracking: 2,
  },
  {
    id: 'oswald',
    label: 'Oswald Cinema',
    cssFamily: '"Oswald", sans-serif',
    weight: '700',
    tracking: 2.5,
  },
  {
    id: 'outfit',
    label: 'Outfit Studio',
    cssFamily: '"Outfit", sans-serif',
    weight: '800',
    tracking: -1,
  },
];

export const HIGHLIGHT_COLOR_SWATCHES = [
  { label: 'Electric Blue', value: '#60A5FA' },
  { label: 'Neon Violet', value: '#A78BFA' },
  { label: 'Creator Yellow', value: '#FDE047' },
  { label: 'Cyan Glow', value: '#22D3EE' },
  { label: 'Crisp White', value: '#FFFFFF' },
  { label: 'Alert Coral', value: '#FB7185' },
];

export function getStyleById(id: string): ThumbnailStylePreset {
  return THUMBNAIL_STYLES.find((s) => s.id === id) ?? THUMBNAIL_STYLES[0];
}

export function getFontById(id: ThumbnailFontId) {
  return FONT_OPTIONS.find((f) => f.id === id) ?? FONT_OPTIONS[0];
}
