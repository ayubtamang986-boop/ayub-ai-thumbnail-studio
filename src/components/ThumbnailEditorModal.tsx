import { useEffect, useRef, useState } from 'react';
import {
  Download,
  RotateCcw,
  X,
  AlignLeft,
  AlignCenter,
  AlignRight,
} from 'lucide-react';
import {
  FONT_OPTIONS,
  HIGHLIGHT_COLOR_SWATCHES,
  getStyleById,
} from '../data/styles';
import type {
  PhotoBlendMode,
  TextAlignPosition,
  TextOverlayConfig,
  ThumbnailVariation,
} from '../types/studio';
import {
  downloadThumbnailAsPng,
  renderThumbnailToCanvas,
} from '../utils/canvasComposer';

interface ThumbnailEditorModalProps {
  variations: ThumbnailVariation[];
  activeVariationId: string;
  onSelectVariation: (id: string) => void;
  onSaveConfig: (id: string, config: TextOverlayConfig, previewDataUrl: string) => void;
  onDownloaded: (variation: ThumbnailVariation, previewDataUrl: string) => void;
  onClose: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

export function ThumbnailEditorModal({
  variations,
  activeVariationId,
  onSelectVariation,
  onSaveConfig,
  onDownloaded,
  onClose,
  onNotify,
}: ThumbnailEditorModalProps) {
  const active =
    variations.find((v) => v.id === activeVariationId) ?? variations[0];
  const [config, setConfig] = useState<TextOverlayConfig>(active.config);
  const [isDownloading, setIsDownloading] = useState(false);
  const [activeTab, setActiveTab] = useState<'text' | 'photo'>('text');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    setConfig(active.config);
  }, [active.id]);

  // Escape key handler
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  // Live 1280x720 Canvas rendering whenever config or active variation changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;

    const timer = window.setTimeout(async () => {
      await renderThumbnailToCanvas(canvas, {
        styleId: active.styleId,
        layoutId: active.layoutId,
        backdropUrl: active.backdropUrl,
        photoDataUrl: active.photoDataUrl,
        config,
        source: active.source,
      });
      if (!cancelled) {
        try {
          const dataUrl = canvas.toDataURL('image/png', 0.92);
          onSaveConfig(active.id, config, dataUrl);
        } catch {
          // Ignore silent preview sync failure
        }
      }
    }, 60);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    active.id,
    active.styleId,
    active.layoutId,
    active.backdropUrl,
    active.photoDataUrl,
    active.source,
    config,
  ]);

  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      await downloadThumbnailAsPng(
        {
          styleId: active.styleId,
          layoutId: active.layoutId,
          backdropUrl: active.backdropUrl,
          photoDataUrl: active.photoDataUrl,
          config,
          source: active.source,
        },
        config.headline || active.videoTitle || 'ayub-thumbnail'
      );
      const preview = canvasRef.current?.toDataURL('image/png', 0.9) ?? active.previewDataUrl;
      onDownloaded({ ...active, config }, preview);
      onNotify('Downloaded 1280×720 PNG thumbnail.', 'success');
    } catch {
      onNotify('Failed to export PNG. Please try again.', 'error');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleReset = () => {
    const style = getStyleById(active.styleId);
    setConfig((prev) => ({
      ...prev,
      fontId: style.defaultFont,
      fontSize: 122,
      textColor: style.defaultHeadlineColor,
      highlightColor: style.defaultHighlightColor,
      strokeWidth: 8,
      glowIntensity: 20,
      photoScale: 1.08,
      photoOffsetX: 0,
      photoOffsetY: 0,
      vignette: style.vignetteStrength,
      contrastBoost: 1.08,
      uppercase: true,
    }));
  };

  const update = <K extends keyof TextOverlayConfig>(
    key: K,
    value: TextOverlayConfig[K]
  ) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Thumbnail preview and text editor"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#030408]/88 p-2 backdrop-blur-md sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-pop flex max-h-[96vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/[0.12] bg-[#0B0E17] shadow-[0_0_80px_rgba(0,0,0,0.85)]">
        {/* Top bar */}
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-white/[0.08] px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <h2 className="truncate text-base font-bold text-white sm:text-lg">
              {String(active.variationIndex + 1).padStart(2, '0')}. {active.label}
            </h2>
            <p className="truncate text-xs text-slate-400 tabular-nums">
              1280×720 PNG · {active.source === 'ai' ? 'AI Generated' : 'Studio Composed'}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              disabled={isDownloading}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:from-violet-500 hover:to-blue-500 disabled:opacity-60 sm:px-4 sm:text-sm"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">
                {isDownloading ? 'Exporting...' : 'Download 1280×720 PNG'}
              </span>
              <span className="sm:hidden">{isDownloading ? '...' : 'PNG'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close editor"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-white/[0.1] bg-white/[0.03] text-slate-300 transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Content body: Preview left + Controls right */}
        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[1fr_360px]">
          {/* Live 1280x720 Canvas Stage */}
          <div className="flex flex-col justify-center gap-4 bg-[#06070B] p-4 sm:p-6">
            <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/[0.1] bg-black shadow-2xl">
              <canvas
                ref={canvasRef}
                className="h-full w-full object-contain"
                aria-label="Live 1280 by 720 thumbnail canvas preview"
              />
            </div>

            {/* Variation switcher strip */}
            <div className="grid grid-cols-4 gap-2.5">
              {variations.map((v) => {
                const selected = v.id === active.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => onSelectVariation(v.id)}
                    className={`group relative cursor-pointer overflow-hidden rounded-lg border transition ${
                      selected
                        ? 'border-violet-400 shadow-[0_0_18px_rgba(139,92,246,0.4)]'
                        : 'border-white/[0.08] opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={v.previewDataUrl}
                      alt={`Switch to variation ${v.variationIndex + 1}`}
                      className="aspect-video w-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right customization controls */}
          <div className="flex flex-col border-t border-white/[0.08] bg-[#0D1019] p-4 sm:p-5 lg:border-l lg:border-t-0 lg:overflow-y-auto">
            {/* Segmented tab switcher */}
            <div className="mb-4 grid grid-cols-2 gap-1 rounded-lg bg-[#07090F] p-1">
              <button
                type="button"
                onClick={() => setActiveTab('text')}
                className={`min-h-[38px] cursor-pointer rounded-md text-xs font-semibold transition-colors ${
                  activeTab === 'text'
                    ? 'bg-gradient-to-r from-violet-600/90 to-blue-600/90 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Text & Style
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('photo')}
                className={`min-h-[38px] cursor-pointer rounded-md text-xs font-semibold transition-colors ${
                  activeTab === 'photo'
                    ? 'bg-gradient-to-r from-violet-600/90 to-blue-600/90 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Photo & Lighting
              </button>
            </div>

            {activeTab === 'text' ? (
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Main Thumbnail Text
                  </label>
                  <input
                    type="text"
                    value={config.headline}
                    onChange={(e) => update('headline', e.target.value)}
                    maxLength={48}
                    placeholder="e.g. THE HIDDEN FILE"
                    className="min-h-[42px] w-full rounded-lg border border-white/[0.1] bg-[#07090F] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-xs font-medium text-slate-300">
                      Top Kicker Line
                    </label>
                    <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-400">
                      <input
                        type="checkbox"
                        checked={config.showSubtext}
                        onChange={(e) => update('showSubtext', e.target.checked)}
                        className="accent-violet-500"
                      />
                      Show
                    </label>
                  </div>
                  <input
                    type="text"
                    value={config.subtext}
                    onChange={(e) => update('subtext', e.target.value)}
                    maxLength={32}
                    placeholder="e.g. UNTOLD TRUTH"
                    disabled={!config.showSubtext}
                    className="min-h-[42px] w-full rounded-lg border border-white/[0.1] bg-[#07090F] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none disabled:opacity-45"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Font Style
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {FONT_OPTIONS.map((font) => (
                      <button
                        key={font.id}
                        type="button"
                        onClick={() => update('fontId', font.id)}
                        className={`min-h-[38px] cursor-pointer rounded-lg border px-2.5 text-xs font-semibold transition ${
                          config.fontId === font.id
                            ? 'border-violet-400 bg-violet-500/15 text-white'
                            : 'border-white/[0.08] bg-[#07090F] text-slate-400 hover:text-white'
                        }`}
                      >
                        {font.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Alignment
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'left', label: 'Left', icon: AlignLeft },
                        { id: 'center', label: 'Center', icon: AlignCenter },
                        { id: 'right', label: 'Right', icon: AlignRight },
                      ] as Array<{
                        id: TextAlignPosition;
                        label: string;
                        icon: typeof AlignLeft;
                      }>
                    ).map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => update('position', id)}
                        className={`inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border text-xs font-medium transition ${
                          config.position === id
                            ? 'border-blue-400 bg-blue-500/15 text-white'
                            : 'border-white/[0.08] bg-[#07090F] text-slate-400 hover:text-white'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-medium text-slate-300">
                    Highlight Accent Color
                  </label>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {HIGHLIGHT_COLOR_SWATCHES.map((swatch) => (
                      <button
                        key={swatch.value}
                        type="button"
                        title={swatch.label}
                        aria-label={`Set accent color to ${swatch.label}`}
                        onClick={() => update('highlightColor', swatch.value)}
                        className={`h-8 w-8 cursor-pointer rounded-full border-2 transition-transform hover:scale-110 ${
                          config.highlightColor.toLowerCase() ===
                          swatch.value.toLowerCase()
                            ? 'border-white shadow-[0_0_12px_rgba(255,255,255,0.45)]'
                            : 'border-transparent'
                        }`}
                        style={{ backgroundColor: swatch.value }}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-3 pt-1">
                  <SliderRow
                    label="Text Size"
                    value={config.fontSize}
                    min={76}
                    max={158}
                    unit="px"
                    onChange={(v) => update('fontSize', v)}
                  />
                  <SliderRow
                    label="Outline Stroke"
                    value={config.strokeWidth}
                    min={0}
                    max={16}
                    unit="px"
                    onChange={(v) => update('strokeWidth', v)}
                  />
                  <SliderRow
                    label="Neon Text Glow"
                    value={config.glowIntensity}
                    min={0}
                    max={38}
                    unit="px"
                    onChange={(v) => update('glowIntensity', v)}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {active.photoDataUrl ? (
                  <>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-slate-300">
                        Photo Framing Mode
                      </label>
                      <div className="grid grid-cols-1 gap-2">
                        {(
                          [
                            { id: 'cinematic-blend', label: 'Seamless Cinematic Blend' },
                            { id: 'framed-glow', label: 'Neon Border Portrait Frame' },
                            { id: 'spotlight-cut', label: 'Soft Spotlight Oval' },
                          ] as Array<{ id: PhotoBlendMode; label: string }>
                        ).map((mode) => (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() => update('photoBlend', mode.id)}
                            className={`min-h-[38px] cursor-pointer rounded-lg border px-3 text-left text-xs font-semibold transition ${
                              config.photoBlend === mode.id
                                ? 'border-violet-400 bg-violet-500/15 text-white'
                                : 'border-white/[0.08] bg-[#07090F] text-slate-400 hover:text-white'
                            }`}
                          >
                            {mode.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <SliderRow
                      label="Photo Zoom"
                      value={Math.round(config.photoScale * 100)}
                      min={85}
                      max={160}
                      unit="%"
                      onChange={(v) => update('photoScale', v / 100)}
                    />
                    <SliderRow
                      label="Photo Horizontal Offset"
                      value={config.photoOffsetX}
                      min={-160}
                      max={160}
                      unit="px"
                      onChange={(v) => update('photoOffsetX', v)}
                    />
                    <SliderRow
                      label="Photo Vertical Offset"
                      value={config.photoOffsetY}
                      min={-120}
                      max={120}
                      unit="px"
                      onChange={(v) => update('photoOffsetY', v)}
                    />
                  </>
                ) : (
                  <p className="rounded-xl border border-white/[0.08] bg-[#07090F] p-3.5 text-xs leading-relaxed text-slate-400">
                    Upload a personal photo in the main studio panel to fine-tune portrait blend mode, zoom, and positioning here.
                  </p>
                )}

                <div className="space-y-3 pt-1">
                  <SliderRow
                    label="Dark Vignette"
                    value={Math.round(config.vignette * 100)}
                    min={20}
                    max={92}
                    unit="%"
                    onChange={(v) => update('vignette', v / 100)}
                  />
                  <SliderRow
                    label="Contrast Boost"
                    value={Math.round(config.contrastBoost * 100)}
                    min={85}
                    max={135}
                    unit="%"
                    onChange={(v) => update('contrastBoost', v / 100)}
                  />
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleReset}
              className="mt-6 inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/[0.1] bg-white/[0.03] px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-white/[0.07] hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Style Defaults
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface SliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  onChange: (value: number) => void;
}

function SliderRow({ label, value, min, max, unit, onChange }: SliderRowProps) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="font-medium text-slate-300">{label}</span>
        <span className="font-mono text-slate-400 tabular-nums">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="studio-slider w-full"
      />
    </div>
  );
}
