import { Download, Trash2 } from 'lucide-react';
import type { SavedThumbnailRecord } from '../types/studio';

interface HistoryGalleryProps {
  items: SavedThumbnailRecord[];
  onDownload: (item: SavedThumbnailRecord) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

export function HistoryGallery({
  items,
  onDownload,
  onDelete,
  onClearAll,
}: HistoryGalleryProps) {
  return (
    <section id="history" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-3 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Recent Studio Exports
          </h2>
          <p className="mt-1.5 text-sm text-slate-400">
            Saved locally on this device so you can re-download your favorite thumbnails anytime.
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="min-h-[38px] cursor-pointer self-start whitespace-nowrap rounded-lg border border-white/[0.1] bg-white/[0.02] px-3.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-200 sm:self-auto"
          >
            Clear History
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/[0.12] bg-[#0B0E17] px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-300">
            No saved thumbnails yet
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Generate or download any thumbnail above and it will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item) => (
            <article
              key={item.id}
              className="group overflow-hidden rounded-xl border border-white/[0.08] bg-[#0D1019] transition duration-200 hover:border-blue-400/50"
            >
              <div className="aspect-video w-full overflow-hidden bg-[#06070B]">
                <img
                  src={item.previewDataUrl}
                  alt={item.headline || item.videoTitle}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-3.5">
                <div className="truncate text-sm font-semibold text-white">
                  {item.headline || item.videoTitle}
                </div>
                <div className="mt-0.5 truncate text-xs text-slate-400">
                  {item.styleName} · {item.source === 'ai' ? 'AI' : 'Studio'}
                </div>

                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onDownload(item)}
                    className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-600"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Download
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(item.id)}
                    aria-label={`Remove ${item.headline} from history`}
                    className="flex h-[38px] w-[38px] shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.02] text-slate-400 transition-colors hover:border-rose-400/40 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
