import { Download, Expand, SlidersHorizontal } from 'lucide-react';
import type { ThumbnailVariation } from '../types/studio';

interface VariationGridProps {
  variations: ThumbnailVariation[];
  downloadingId: string | null;
  onEdit: (variation: ThumbnailVariation) => void;
  onDownload: (variation: ThumbnailVariation) => void;
  onRegenerate: () => void;
  onDownloadAll: () => void;
  isExportingAll: boolean;
}

export function VariationGrid({
  variations,
  downloadingId,
  onEdit,
  onDownload,
  onRegenerate,
  onDownloadAll,
  isExportingAll,
}: VariationGridProps) {
  if (variations.length === 0) return null;

  const isAi = variations[0]?.source === 'ai';

  return (
    <section
      id="results"
      className="animate-fade-in rounded-2xl border border-white/[0.08] bg-[#0D1019] p-5 sm:p-7"
    >
      <div className="mb-6 flex flex-col gap-4 border-b border-white/[0.07] pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
            Your 4 Thumbnail Variations
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            {isAi ? 'AI Generated' : 'Studio Composed'} · 1280×720 PNG · Click any thumbnail to edit text or preview full-screen
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRegenerate}
            className="min-h-[42px] cursor-pointer whitespace-nowrap rounded-lg border border-white/[0.12] bg-white/[0.03] px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:border-violet-400/50 hover:bg-violet-500/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500"
          >
            Generate Again
          </button>
          <button
            type="button"
            onClick={onDownloadAll}
            disabled={isExportingAll}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-sm font-semibold text-white transition duration-150 hover:from-violet-500 hover:to-blue-500 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            {isExportingAll ? 'Exporting 4...' : 'Download All 4 PNG'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {variations.map((item) => {
          const isDownloading = downloadingId === item.id;

          return (
            <article
              key={item.id}
              className="group overflow-hidden rounded-xl border border-white/[0.08] bg-[#080A11] transition duration-200 hover:border-violet-400/60 hover:shadow-[0_0_32px_rgba(139,92,246,0.18)]"
            >
              {/* Clickable 16:9 thumbnail preview */}
              <button
                type="button"
                onClick={() => onEdit(item)}
                className="relative block aspect-video w-full cursor-pointer overflow-hidden bg-[#06070B] text-left focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-violet-500"
                aria-label={`Open full preview and editor for ${item.label}`}
              >
                <img
                  src={item.previewDataUrl}
                  alt={`Thumbnail variation ${item.variationIndex + 1}: ${item.label}`}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 flex items-center justify-center bg-[#06070B]/45 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                >
                  <span className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-[#090C16]/90 px-4 py-2 text-sm font-semibold text-white backdrop-blur-sm">
                    <Expand className="h-4 w-4" />
                    Preview & Edit Text
                  </span>
                </div>
              </button>

              {/* Clean unboxed metadata & action footer */}
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-white">
                    {String(item.variationIndex + 1).padStart(2, '0')}. {item.label}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400 tabular-nums">
                    {item.source === 'ai' ? 'AI' : 'Studio'} · 1280×720 PNG
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onEdit(item)}
                    aria-label={`Edit text and framing for variation ${item.variationIndex + 1}`}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/[0.1] bg-white/[0.03] px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-violet-400/50 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDownload(item)}
                    disabled={isDownloading}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-600/90 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    {isDownloading ? 'Saving...' : 'PNG'}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
