import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Layers,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { BeginnerGuide } from './components/BeginnerGuide';
import { GeneratingOverlay } from './components/GeneratingOverlay';
import { HistoryGallery } from './components/HistoryGallery';
import { Navbar } from './components/Navbar';
import { PhotoUploader } from './components/PhotoUploader';
import { StyleSelector } from './components/StyleSelector';
import { ThumbnailEditorModal } from './components/ThumbnailEditorModal';
import { VariationGrid } from './components/VariationGrid';
import {
  THUMBNAIL_STYLES,
  VARIATION_RECIPES,
  getStyleById,
} from './data/styles';
import type {
  HookSuggestion,
  SavedThumbnailRecord,
  TextOverlayConfig,
  ThumbnailStyleId,
  ThumbnailVariation,
} from './types/studio';
import {
  createCompactHistoryPreview,
  downloadThumbnailAsPng,
  renderThumbnailToDataUrl,
} from './utils/canvasComposer';

const HISTORY_STORAGE_KEY = 'ayub_ai_thumbnail_history_v1';
const MAX_HISTORY_ITEMS = 12;

interface ToastState {
  message: string;
  tone: 'success' | 'error';
}

interface AiErrorBanner {
  code: string;
  message: string;
  canUseLocalComposer?: boolean;
}

function loadSavedHistory(): SavedThumbnailRecord[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_HISTORY_ITEMS) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const studioRef = useRef<HTMLElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  // Core inputs
  const [videoTitle, setVideoTitle] = useState(
    'The Unsolved Mystery Nobody Talks About'
  );
  const [headlineText, setHeadlineText] = useState('THE HIDDEN FILE');
  const [subtext, setSubtext] = useState('UNTOLD TRUTH');
  const [showSubtext, setShowSubtext] = useState(true);
  const [selectedStyleId, setSelectedStyleId] =
    useState<ThumbnailStyleId>('dark-documentary');

  // Personal photo upload
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoName, setPhotoName] = useState('');

  // Generation state
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationMode, setGenerationMode] = useState<'ai' | 'local'>('ai');
  const [aiError, setAiError] = useState<AiErrorBanner | null>(null);
  const [lastModeUsed, setLastModeUsed] = useState<'ai' | 'local'>('local');

  // AI headline hooks
  const [hookSuggestions, setHookSuggestions] = useState<HookSuggestion[]>([]);
  const [isLoadingHooks, setIsLoadingHooks] = useState(false);

  // Generated 4 variations
  const [variations, setVariations] = useState<ThumbnailVariation[]>([]);
  const [activeEditorId, setActiveEditorId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [isExportingAll, setIsExportingAll] = useState(false);

  // Live Hero showcase preview
  const [heroPreviewIndex, setHeroPreviewIndex] = useState(2); // Gaming neon preview default
  const [history, setHistory] = useState<SavedThumbnailRecord[]>(() =>
    typeof window !== 'undefined' ? loadSavedHistory() : []
  );

  // Toast feedback
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Server capability hint (boolean only; never exposes secret keys)
  const [serverAiConfigured, setServerAiConfigured] = useState<boolean | null>(
    null
  );

  const selectedStyle = getStyleById(selectedStyleId);
  const heroStyle = THUMBNAIL_STYLES[heroPreviewIndex] ?? THUMBNAIL_STYLES[2];

  const notify = useCallback(
    (message: string, tone: 'success' | 'error' = 'success') => {
      setToast({ message, tone });
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => setToast(null), 3800);
    },
    []
  );

  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.aiConfigured === 'boolean') {
          setServerAiConfigured(data.aiConfigured);
        }
      })
      .catch(() => {
        // Ignore transient network check failure
      });
    return () => {
      active = false;
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Persist history to localStorage safely
  useEffect(() => {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // If quota exceeded, trim older entries cleanly
      try {
        window.localStorage.setItem(
          HISTORY_STORAGE_KEY,
          JSON.stringify(history.slice(0, 6))
        );
      } catch {
        // Ignore storage restrictions
      }
    }
  }, [history]);

  // Subtle hero preview cycling across our 6 styles
  useEffect(() => {
    const timer = window.setInterval(() => {
      setHeroPreviewIndex((prev) => (prev + 1) % THUMBNAIL_STYLES.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, []);

  const scrollToStudio = () => {
    studioRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectStyle = (styleId: ThumbnailStyleId) => {
    const style = getStyleById(styleId);
    setSelectedStyleId(styleId);
    setSubtext(style.defaultSubtext);
    setAiError(null);
  };

  const saveToHistory = useCallback(
    async (variation: ThumbnailVariation, renderedDataUrl: string) => {
      const style = getStyleById(variation.styleId);
      const compactUrl = await createCompactHistoryPreview(renderedDataUrl);
      const record: SavedThumbnailRecord = {
        id: `${variation.id}-${Date.now()}`,
        videoTitle: variation.videoTitle,
        headline: variation.config.headline || variation.videoTitle,
        styleName: style.name,
        styleId: variation.styleId,
        source: variation.source,
        previewDataUrl: compactUrl,
        createdAt: Date.now(),
      };
      setHistory((prev) => [record, ...prev].slice(0, MAX_HISTORY_ITEMS));
    },
    []
  );

  // Build 4 real distinct 1280x720 local studio variations
  const composeLocalVariations = useCallback(async () => {
    const cleanTitle = videoTitle.trim();
    if (!cleanTitle) {
      notify('Please enter a YouTube video title or topic first.', 'error');
      return;
    }

    const style = getStyleById(selectedStyleId);
    const derivedHeadline =
      headlineText.trim() ||
      cleanTitle
        .split(/\s+/)
        .slice(0, 4)
        .join(' ');

    setGenerationMode('local');
    setLastModeUsed('local');
    setIsGenerating(true);
    setAiError(null);

    try {
      // Short intentional visual transition so users clearly experience the modern studio render state
      const minWait = new Promise((resolve) => setTimeout(resolve, 900));

      const built: ThumbnailVariation[] = [];
      for (let i = 0; i < VARIATION_RECIPES.length; i++) {
        const recipe = VARIATION_RECIPES[i];
        const config: TextOverlayConfig = {
          headline: derivedHeadline,
          subtext: subtext.trim() || style.defaultSubtext,
          fontId:
            i === 1
              ? 'anton'
              : i === 2
                ? 'oswald'
                : style.defaultFont,
          fontSize: i === 1 ? 116 : i === 2 ? 124 : 128,
          textColor: style.defaultHeadlineColor,
          highlightColor:
            i === 3 ? style.secondaryAccent : style.defaultHighlightColor,
          strokeWidth: i === 3 ? 10 : 8,
          glowIntensity: i === 2 ? 26 : 18,
          position: recipe.defaultPosition,
          uppercase: true,
          showSubtext,
          photoScale: i === 2 ? 1.18 : 1.06,
          photoOffsetX: 0,
          photoOffsetY: 0,
          photoBlend:
            i === 3
              ? 'framed-glow'
              : i === 1
                ? 'spotlight-cut'
                : 'cinematic-blend',
          vignette: style.vignetteStrength,
          contrastBoost: i === 3 ? 1.14 : 1.08,
        };

        const previewDataUrl = await renderThumbnailToDataUrl({
          styleId: selectedStyleId,
          layoutId: recipe.layoutId,
          backdropUrl: style.backdropUrl,
          photoDataUrl,
          config,
          source: 'local',
        });

        built.push({
          id: `studio-${Date.now()}-${i + 1}`,
          variationIndex: i,
          label: recipe.label,
          layoutId: recipe.layoutId,
          source: 'local',
          styleId: selectedStyleId,
          backdropUrl: style.backdropUrl,
          photoDataUrl,
          previewDataUrl,
          config,
          videoTitle: cleanTitle,
          createdAt: Date.now(),
        });
      }

      await minWait;
      setVariations(built);
      notify('Composed 4 studio 1280×720 thumbnail variations.', 'success');
      window.setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    } catch {
      notify('Failed to compose thumbnails. Please try again.', 'error');
    } finally {
      setIsGenerating(false);
    }
  }, [
    headlineText,
    notify,
    photoDataUrl,
    selectedStyleId,
    showSubtext,
    subtext,
    videoTitle,
  ]);

  // Real AI 4-variation generation via server-side @google/genai
  const generateAiVariations = useCallback(async () => {
    const cleanTitle = videoTitle.trim();
    if (!cleanTitle) {
      notify('Please enter a YouTube video title or topic first.', 'error');
      return;
    }

    setGenerationMode('ai');
    setLastModeUsed('ai');
    setIsGenerating(true);
    setAiError(null);

    try {
      const response = await fetch('/api/thumbnails/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: cleanTitle,
          headline: headlineText.trim(),
          styleId: selectedStyleId,
          photoDataUrl: photoDataUrl || undefined,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !Array.isArray(data.images) || data.images.length === 0) {
        setAiError({
          code: data.code || 'UPSTREAM_ERROR',
          message:
            data.message ||
            'AI image generation requires a billing-enabled GEMINI_API_KEY in Settings > Secrets.',
          canUseLocalComposer: true,
        });
        return;
      }

      const style = getStyleById(selectedStyleId);
      const derivedHeadline =
        headlineText.trim() ||
        cleanTitle
          .split(/\s+/)
          .slice(0, 4)
          .join(' ');

      const rendered: ThumbnailVariation[] = [];
      for (let i = 0; i < data.images.length; i++) {
        const aiImg = data.images[i] as {
          id: string;
          variationIndex: number;
          label: string;
          imageDataUrl: string;
        };
        const recipe = VARIATION_RECIPES[i] ?? VARIATION_RECIPES[0];

        const config: TextOverlayConfig = {
          headline: derivedHeadline,
          subtext: subtext.trim() || style.defaultSubtext,
          fontId: style.defaultFont,
          fontSize: 124,
          textColor: style.defaultHeadlineColor,
          highlightColor: style.defaultHighlightColor,
          strokeWidth: 8,
          glowIntensity: 20,
          position: recipe.defaultPosition,
          uppercase: true,
          showSubtext,
          photoScale: 1,
          photoOffsetX: 0,
          photoOffsetY: 0,
          photoBlend: 'cinematic-blend',
          vignette: 0.48,
          contrastBoost: 1.06,
        };

        const previewDataUrl = await renderThumbnailToDataUrl({
          styleId: selectedStyleId,
          layoutId: recipe.layoutId,
          backdropUrl: aiImg.imageDataUrl,
          photoDataUrl: null, // AI already integrated the uploaded reference photo
          config,
          source: 'ai',
        });

        rendered.push({
          id: aiImg.id,
          variationIndex: i,
          label: aiImg.label || recipe.label,
          layoutId: recipe.layoutId,
          source: 'ai',
          styleId: selectedStyleId,
          backdropUrl: aiImg.imageDataUrl,
          photoDataUrl: null,
          previewDataUrl,
          config,
          videoTitle: cleanTitle,
          createdAt: Date.now(),
        });
      }

      setVariations(rendered);
      notify(
        data.message || `Generated ${rendered.length} AI thumbnail variations.`,
        'success'
      );
      window.setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    } catch {
      setAiError({
        code: 'NETWORK_ERROR',
        message:
          'Could not reach the thumbnail server. Please try again or compose 4 local style variants.',
        canUseLocalComposer: true,
      });
    } finally {
      setIsGenerating(false);
    }
  }, [
    headlineText,
    notify,
    photoDataUrl,
    selectedStyleId,
    showSubtext,
    subtext,
    videoTitle,
  ]);

  // Real AI headline hook suggestions using gemini-helium
  const handleSuggestHooks = async () => {
    const cleanTitle = videoTitle.trim();
    if (!cleanTitle) {
      notify('Enter a video title first to get text ideas.', 'error');
      return;
    }

    setIsLoadingHooks(true);
    try {
      const response = await fetch('/api/thumbnails/hooks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: cleanTitle, styleId: selectedStyleId }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !Array.isArray(data.hooks)) {
        notify(
          data.message ||
            'Hook suggestions need GEMINI_API_KEY configured in Settings > Secrets.',
          'error'
        );
        return;
      }
      setHookSuggestions(data.hooks);
      if (data.hooks[0]?.headline) {
        notify('4 punchy headline hooks ready below.', 'success');
      }
    } catch {
      notify('Could not fetch headline ideas right now.', 'error');
    } finally {
      setIsLoadingHooks(false);
    }
  };

  const handleDownloadSingle = async (variation: ThumbnailVariation) => {
    setDownloadingId(variation.id);
    try {
      await downloadThumbnailAsPng(
        {
          styleId: variation.styleId,
          layoutId: variation.layoutId,
          backdropUrl: variation.backdropUrl,
          photoDataUrl: variation.photoDataUrl,
          config: variation.config,
          source: variation.source,
        },
        variation.config.headline || variation.videoTitle
      );
      await saveToHistory(variation, variation.previewDataUrl);
      notify('Saved 1280×720 PNG to your downloads.', 'success');
    } catch {
      notify('Could not export PNG. Please try again.', 'error');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDownloadAll = async () => {
    if (variations.length === 0) return;
    setIsExportingAll(true);
    try {
      for (const item of variations) {
        await downloadThumbnailAsPng(
          {
            styleId: item.styleId,
            layoutId: item.layoutId,
            backdropUrl: item.backdropUrl,
            photoDataUrl: item.photoDataUrl,
            config: item.config,
            source: item.source,
          },
          `${item.config.headline || item.videoTitle}-v${item.variationIndex + 1}`
        );
        await saveToHistory(item, item.previewDataUrl);
        await new Promise((resolve) => setTimeout(resolve, 260));
      }
      notify(`Downloaded all ${variations.length} thumbnails (1280×720 PNG).`, 'success');
    } catch {
      notify('Some PNG downloads failed. Try downloading individually.', 'error');
    } finally {
      setIsExportingAll(false);
    }
  };

  const handleUpdateVariationConfig = useCallback(
    (id: string, config: TextOverlayConfig, previewDataUrl: string) => {
      setVariations((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, config, previewDataUrl } : item
        )
      );
    },
    []
  );

  const handleHistoryDownload = (item: SavedThumbnailRecord) => {
    const link = document.createElement('a');
    link.href = item.previewDataUrl;
    const safeName = (item.headline || item.videoTitle || 'ayub-thumbnail')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 42);
    link.download = `${safeName}.jpg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    notify('Thumbnail downloaded from history.', 'success');
  };

  const handleApplyExample = (styleId: ThumbnailStyleId) => {
    const style = getStyleById(styleId);
    setSelectedStyleId(styleId);
    setVideoTitle(style.exampleTitle);
    setHeadlineText(style.exampleHeadline);
    setSubtext(style.defaultSubtext);
    setShowSubtext(true);
    setAiError(null);
    scrollToStudio();
  };

  return (
    <div id="top" className="studio-grid-bg min-h-screen bg-[#06070B] text-slate-100">
      <Navbar onCreateClick={scrollToStudio} />

      <main>
        {/* Hero Split Section */}
        <section className="mx-auto max-w-7xl px-4 pb-12 pt-10 sm:px-6 sm:pt-14 lg:px-8 lg:pb-16">
          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Left Copy Column */}
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-xs font-medium tracking-wider text-violet-300">
                16:9 YouTube Creator Studio · 1280×720 PNG
              </p>
              <h1
                className="mt-3 text-4xl font-extrabold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-[3.5rem]"
                style={{ textWrap: 'balance' }}
              >
                Turn any video idea into{' '}
                <span className="bg-gradient-to-r from-violet-400 via-blue-400 to-cyan-300 bg-clip-text text-transparent">
                  stop-scrolling
                </span>{' '}
                thumbnails.
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-300">
                Enter your title, upload your photo, pick one of 6 signature creator styles, and export 4 bold, readable 1280×720 PNG thumbnails ready for YouTube mobile feeds.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={scrollToStudio}
                  className="inline-flex min-h-[48px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-6 py-3 text-sm font-bold text-white shadow-[0_0_36px_rgba(124,58,237,0.38)] transition duration-150 hover:from-violet-500 hover:to-blue-500 hover:shadow-[0_0_42px_rgba(59,130,246,0.48)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 active:scale-[0.98]"
                >
                  <Wand2 className="h-4 w-4" aria-hidden="true" />
                  Start Creating Free
                </button>
                <a
                  href="#styles"
                  className="inline-flex min-h-[48px] items-center whitespace-nowrap rounded-xl border border-white/[0.12] bg-white/[0.03] px-5 py-3 text-sm font-semibold text-slate-200 transition-colors hover:border-violet-400/50 hover:bg-white/[0.06] hover:text-white"
                >
                  Browse 6 Styles
                </a>
              </div>
            </div>

            {/* Right Interactive Showcase Frame */}
            <div className="flex flex-col lg:col-span-6">
              <div className="relative flex flex-1 flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0B0E17] p-3 shadow-[0_0_60px_rgba(79,70,229,0.16)]">
                <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[#05070B]">
                  <img
                    src={heroStyle.backdropUrl}
                    alt={`${heroStyle.name} showcase thumbnail`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition duration-700"
                  />
                  {heroStyle.maskLeftEdge && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 w-3/5 bg-gradient-to-r from-[#05070d]/95 via-[#05070d]/70 to-transparent"
                    />
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#05070d]/85 via-[#05070d]/35 to-transparent"
                  />

                  {/* Crisp bold example headline */}
                  <div className="pointer-events-none absolute inset-y-0 left-6 flex max-w-[68%] flex-col justify-center sm:left-8">
                    <span
                      className="text-[11px] font-bold tracking-[0.2em] uppercase sm:text-xs"
                      style={{ color: heroStyle.defaultHighlightColor }}
                    >
                      {heroStyle.defaultSubtext}
                    </span>
                    <span
                      className="mt-1.5 text-3xl font-black uppercase leading-[0.94] tracking-tight text-white drop-shadow-[0_6px_18px_rgba(0,0,0,0.9)] sm:text-5xl"
                      style={{ fontFamily: '"Barlow Condensed", "Oswald", sans-serif' }}
                    >
                      {heroStyle.exampleHeadline}
                    </span>
                  </div>
                </div>

                {/* Minimal unboxed switcher bar */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
                  <div className="text-xs text-slate-400">
                    {heroStyle.name} · <span className="font-mono tabular-nums">1280×720</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {THUMBNAIL_STYLES.map((style, idx) => (
                      <button
                        key={style.id}
                        type="button"
                        aria-label={`Preview ${style.name}`}
                        onClick={() => setHeroPreviewIndex(idx)}
                        className={`h-2 cursor-pointer rounded-full transition-all duration-200 ${
                          idx === heroPreviewIndex
                            ? 'w-7 bg-gradient-to-r from-violet-500 to-blue-400'
                            : 'w-2 bg-white/20 hover:bg-white/40'
                        }`}
                      />
                    ))}
                    <button
                      type="button"
                      onClick={() => handleApplyExample(heroStyle.id)}
                      className="ml-2 cursor-pointer whitespace-nowrap text-xs font-semibold text-blue-400 transition-colors hover:text-blue-300"
                    >
                      Use style
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Full-width Studio Specs Row */}
          <div className="mt-8 grid grid-cols-2 gap-4 border-t border-white/[0.08] pt-6 sm:grid-cols-4">
            {[
              { label: 'Export Resolution', value: '1280 × 720' },
              { label: 'Variations Per Run', value: '4 Unique' },
              { label: 'Creator Styles', value: '6 Presets' },
              { label: 'File Format', value: 'Crisp PNG' },
            ].map((stat) => (
              <div key={stat.label}>
                <div className="font-display text-lg font-bold text-white tabular-nums sm:text-xl">
                  {stat.value}
                </div>
                <div className="mt-0.5 text-xs text-slate-400">{stat.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Main Studio Workspace */}
        <section
          ref={studioRef}
          id="studio"
          className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8"
        >
          <div className="rounded-2xl border border-white/[0.09] bg-[#0D1019] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:p-7 lg:p-8">
            <div className="mb-7 border-b border-white/[0.07] pb-5">
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Thumbnail Studio
              </h2>
              <p className="mt-1.5 text-sm text-slate-400">
                Complete the 3 quick steps below to generate 4 high-contrast 16:9 YouTube thumbnails.
              </p>
            </div>

            <div className="space-y-8">
              {/* Steps 1 & 2 Grid */}
              <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
                {/* Step 1: Video Title & Headline */}
                <div className="space-y-4 lg:col-span-7">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-white">
                      01. Video Title & Bold Thumbnail Text
                    </h3>
                    <button
                      type="button"
                      onClick={handleSuggestHooks}
                      disabled={isLoadingHooks}
                      className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-violet-400/30 bg-violet-500/10 px-3 py-1 text-xs font-semibold text-violet-200 transition-colors hover:border-violet-400/60 hover:bg-violet-500/20 disabled:opacity-60"
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      {isLoadingHooks ? 'Thinking...' : 'Suggest Text Hooks'}
                    </button>
                  </div>

                  <div>
                    <label
                      htmlFor="video-title"
                      className="mb-1.5 block text-xs font-medium text-slate-300"
                    >
                      YouTube Video Title or Topic
                    </label>
                    <input
                      id="video-title"
                      type="text"
                      value={videoTitle}
                      onChange={(e) => setVideoTitle(e.target.value)}
                      maxLength={140}
                      placeholder="e.g. I Survived 24 Hours Inside An Abandoned Bunker"
                      className="min-h-[46px] w-full rounded-xl border border-white/[0.1] bg-[#07090F] px-4 py-2.5 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-500/25"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="headline-text"
                        className="mb-1.5 block text-xs font-medium text-slate-300"
                      >
                        Bold Thumbnail Text (2–4 words)
                      </label>
                      <input
                        id="headline-text"
                        type="text"
                        value={headlineText}
                        onChange={(e) => setHeadlineText(e.target.value)}
                        maxLength={42}
                        placeholder="e.g. DO NOT ENTER"
                        className="min-h-[46px] w-full rounded-xl border border-white/[0.1] bg-[#07090F] px-4 py-2.5 text-sm font-semibold uppercase tracking-wide text-white placeholder:font-normal placeholder:normal-case placeholder:text-slate-500 transition-colors focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
                      />
                    </div>

                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <label
                          htmlFor="subtext-input"
                          className="text-xs font-medium text-slate-300"
                        >
                          Small Kicker Line
                        </label>
                        <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-400">
                          <input
                            type="checkbox"
                            checked={showSubtext}
                            onChange={(e) => setShowSubtext(e.target.checked)}
                            className="accent-violet-500"
                          />
                          Show
                        </label>
                      </div>
                      <input
                        id="subtext-input"
                        type="text"
                        value={subtext}
                        onChange={(e) => setSubtext(e.target.value)}
                        maxLength={32}
                        disabled={!showSubtext}
                        placeholder="e.g. TRUE STORY"
                        className="min-h-[46px] w-full rounded-xl border border-white/[0.1] bg-[#07090F] px-4 py-2.5 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-blue-400 focus:outline-none disabled:opacity-45"
                      />
                    </div>
                  </div>

                  {/* AI Hook Suggestions (shown when returned) */}
                  {hookSuggestions.length > 0 && (
                    <div className="rounded-xl border border-violet-500/25 bg-[#090C16] p-3.5">
                      <div className="mb-2.5 text-xs font-medium text-violet-300">
                        Click a hook to apply it instantly
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {hookSuggestions.map((hook, idx) => (
                          <button
                            key={`${hook.headline}-${idx}`}
                            type="button"
                            onClick={() => {
                              setHeadlineText(hook.headline);
                              if (hook.subtext) setSubtext(hook.subtext);
                            }}
                            className="cursor-pointer rounded-lg border border-white/[0.08] bg-[#0D111E] px-3 py-2 text-left transition-colors hover:border-violet-400/60 hover:bg-violet-500/10"
                          >
                            <div className="truncate text-sm font-bold uppercase text-white">
                              {hook.headline}
                            </div>
                            <div className="mt-0.5 truncate text-xs text-slate-400">
                              {hook.subtext}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Step 2: Personal Photo Upload */}
                <div className="flex flex-col lg:col-span-5">
                  <h3 className="mb-3 text-sm font-semibold text-white">
                    02. Personal Photo (Optional)
                  </h3>
                  <PhotoUploader
                    photoDataUrl={photoDataUrl}
                    photoName={photoName}
                    onUpload={(dataUrl, name) => {
                      setPhotoDataUrl(dataUrl);
                      setPhotoName(name);
                      notify('Photo added to your thumbnail studio.', 'success');
                    }}
                    onRemove={() => {
                      setPhotoDataUrl(null);
                      setPhotoName('');
                    }}
                    onError={(msg) => notify(msg, 'error')}
                  />
                  <p className="mt-3 text-xs leading-relaxed text-slate-400">
                    Tip: Clear front-facing photos with good light blend best into the neon rim glow. Your photo stays secure during composition.
                  </p>
                </div>
              </div>

              {/* Step 3: 6 Style Presets */}
              <div id="styles" className="scroll-mt-24 pt-2">
                <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                  <h3 className="text-sm font-semibold text-white">
                    03. Choose Thumbnail Style
                  </h3>
                  <span className="text-xs text-slate-400">
                    Selected: <strong className="font-semibold text-white">{selectedStyle.name}</strong>
                  </span>
                </div>

                <StyleSelector
                  selectedStyleId={selectedStyleId}
                  onSelectStyle={handleSelectStyle}
                />
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col gap-3 border-t border-white/[0.07] pt-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-xs text-slate-400">
                  {serverAiConfigured === false
                    ? 'AI generation needs GEMINI_API_KEY in Settings > Secrets · Studio Composer works instantly.'
                    : 'Server-side AI keys remain hidden from the browser · Exports 1280×720 PNG.'}
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    onClick={composeLocalVariations}
                    disabled={isGenerating}
                    className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-white/[0.14] bg-white/[0.04] px-5 py-3 text-sm font-semibold text-white transition-colors hover:border-blue-400/60 hover:bg-blue-500/12 disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                  >
                    <Layers className="h-4 w-4 text-blue-400" aria-hidden="true" />
                    Compose 4 Instant Variants
                  </button>

                  <button
                    type="button"
                    onClick={generateAiVariations}
                    disabled={isGenerating}
                    className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-6 py-3 text-sm font-bold text-white shadow-[0_0_32px_rgba(139,92,246,0.36)] transition duration-150 hover:from-violet-500 hover:to-blue-500 hover:shadow-[0_0_38px_rgba(59,130,246,0.48)] disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400 active:scale-[0.98]"
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    Generate 4 AI Thumbnails
                  </button>
                </div>
              </div>

              {/* Truthful API Key / Upstream Error Notice */}
              {aiError && (
                <div
                  role="alert"
                  className="animate-fade-in flex flex-col gap-4 rounded-xl border border-amber-400/35 bg-amber-500/[0.07] p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3">
                    <AlertCircle
                      className="mt-0.5 h-5 w-5 shrink-0 text-amber-300"
                      aria-hidden="true"
                    />
                    <div>
                      <div className="text-sm font-semibold text-amber-100">
                        AI image generation unavailable
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-amber-100/80">
                        {aiError.message}
                      </p>
                    </div>
                  </div>
                  {aiError.canUseLocalComposer && (
                    <button
                      type="button"
                      onClick={composeLocalVariations}
                      className="min-h-[40px] shrink-0 cursor-pointer whitespace-nowrap rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:from-violet-500 hover:to-blue-500"
                    >
                      Compose 4 Local Style Variants
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Loading Stage or Results Grid */}
          <div ref={resultsRef} className="mt-8 scroll-mt-24">
            {isGenerating ? (
              <GeneratingOverlay
                mode={generationMode}
                styleName={selectedStyle.name}
              />
            ) : (
              variations.length > 0 && (
                <VariationGrid
                  variations={variations}
                  downloadingId={downloadingId}
                  onEdit={(v) => setActiveEditorId(v.id)}
                  onDownload={handleDownloadSingle}
                  onRegenerate={
                    lastModeUsed === 'ai'
                      ? generateAiVariations
                      : composeLocalVariations
                  }
                  onDownloadAll={handleDownloadAll}
                  isExportingAll={isExportingAll}
                />
              )
            )}
          </div>
        </section>

        {/* Recent Saved Exports Gallery */}
        <HistoryGallery
          items={history}
          onDownload={handleHistoryDownload}
          onDelete={(id) => {
            setHistory((prev) => prev.filter((item) => item.id !== id));
            notify('Removed thumbnail from local history.', 'success');
          }}
          onClearAll={() => {
            setHistory([]);
            notify('Cleared local export history.', 'success');
          }}
        />

        {/* Beginner 3-step Guide */}
        <BeginnerGuide />
      </main>

      <footer className="border-t border-white/[0.07] bg-[#05060A]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-8 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <div className="font-medium text-slate-400">
            AYUB AI THUMBNAIL STUDIO
          </div>
          <div>16:9 YouTube Thumbnail Creator · 1280×720 PNG Exports</div>
        </div>
      </footer>

      {/* Interactive Fullscreen Preview & Editor Modal */}
      {activeEditorId && variations.length > 0 && (
        <ThumbnailEditorModal
          variations={variations}
          activeVariationId={activeEditorId}
          onSelectVariation={(id) => setActiveEditorId(id)}
          onSaveConfig={handleUpdateVariationConfig}
          onDownloaded={saveToHistory}
          onClose={() => setActiveEditorId(null)}
          onNotify={notify}
        />
      )}

      {/* Subtle Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="animate-fade-in fixed bottom-5 right-4 z-50 flex max-w-sm items-center gap-2.5 rounded-xl border border-white/[0.14] bg-[#101423]/95 px-4 py-3 text-sm text-white shadow-[0_12px_40px_rgba(0,0,0,0.65)] backdrop-blur-md sm:right-6"
        >
          {toast.tone === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-400" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
          )}
          <span className="leading-snug">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="ml-1 shrink-0 cursor-pointer text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
