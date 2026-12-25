import { useState } from 'react';
import { Check, Image as ImageIcon } from 'lucide-react';
import { THUMBNAIL_STYLES } from '../data/styles';
import type { ThumbnailStyleId } from '../types/studio';

interface StyleSelectorProps {
  selectedStyleId: ThumbnailStyleId;
  onSelectStyle: (styleId: ThumbnailStyleId) => void;
}

export function StyleSelector({
  selectedStyleId,
  onSelectStyle,
}: StyleSelectorProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:gap-4">
      {THUMBNAIL_STYLES.map((style) => {
        const isActive = style.id === selectedStyleId;
        const imgFailed = failedImages[style.id];

        return (
          <button
            key={style.id}
            type="button"
            onClick={() => onSelectStyle(style.id)}
            aria-pressed={isActive}
            className={`group relative cursor-pointer overflow-hidden rounded-xl border text-left transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
              isActive
                ? 'border-violet-400/90 bg-[#121626] shadow-[0_0_28px_rgba(139,92,246,0.28)]'
                : 'border-white/[0.08] bg-[#0D1019] hover:border-blue-400/50 hover:bg-[#111524]'
            }`}
          >
            <div className="relative aspect-video w-full overflow-hidden bg-[#090B12]">
              {!imgFailed ? (
                <img
                  src={style.backdropUrl}
                  alt={`${style.name} thumbnail style preview`}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedImages((prev) => ({ ...prev, [style.id]: true }))
                  }
                  className={`h-full w-full object-cover transition duration-300 ${
                    isActive ? 'scale-[1.04]' : 'group-hover:scale-[1.05]'
                  }`}
                />
              ) : (
                <div
                  className="flex h-full w-full items-center justify-center"
                  style={{
                    background: `linear-gradient(135deg, #090b14, ${style.primaryAccent}40, ${style.secondaryAccent}33)`,
                  }}
                >
                  <ImageIcon className="h-6 w-6 text-white/60" aria-hidden="true" />
                </div>
              )}

              {/* Subtle scrim on Dark Documentary preview so example text stays neat */}
              {style.maskLeftEdge && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-[#05070d]/95 via-[#05070d]/70 to-transparent"
                />
              )}

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06070B]/90 via-transparent to-transparent"
              />

              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-blue-500 text-white shadow-md"
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                </span>
              )}
            </div>

            <div className="px-3 py-2.5">
              <div className="truncate text-sm font-semibold text-white">
                {style.name}
              </div>
              <div className="mt-0.5 truncate text-xs text-slate-400">
                {style.tagline}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
