import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';

interface GeneratingOverlayProps {
  mode: 'ai' | 'local';
  styleName: string;
}

const AI_MESSAGES = [
  'Analyzing video hook and visual composition...',
  'Sculpting dramatic neon rim lighting...',
  'Generating 4 unique 16:9 thumbnail frames...',
  'Applying razor-sharp bold typography...',
];

const LOCAL_MESSAGES = [
  'Preparing 16:9 creator backdrop plate...',
  'Blending lighting, contrast, and vignette...',
  'Composing 4 distinct studio layouts...',
  'Rendering crisp 1280×720 PNG typography...',
];

export function GeneratingOverlay({ mode, styleName }: GeneratingOverlayProps) {
  const messages = mode === 'ai' ? AI_MESSAGES : LOCAL_MESSAGES;
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setStepIndex((prev) => (prev + 1) % messages.length);
    }, 1800);
    return () => window.clearInterval(timer);
  }, [messages.length]);

  return (
    <section
      aria-live="polite"
      className="animate-fade-in overflow-hidden rounded-2xl border border-violet-500/30 bg-[#0B0E17] p-5 sm:p-8"
    >
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600/25 to-blue-600/25">
            <span
              aria-hidden="true"
              className="animate-neon-spin absolute inset-0 rounded-xl border-2 border-transparent border-t-violet-400 border-r-blue-400"
            />
            <Loader2 className="h-5 w-5 text-white" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">
              {mode === 'ai'
                ? 'Generating 4 AI 16:9 Thumbnails'
                : 'Composing 4 Studio Variations'}
            </h3>
            <p className="mt-0.5 text-sm text-slate-300">
              {messages[stepIndex]}
            </p>
          </div>
        </div>

        <div className="font-mono text-xs text-slate-400 tabular-nums">
          {styleName} · 1280×720 PNG
        </div>
      </div>

      {/* 4 animated shimmer variation placeholders */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[0, 1, 2, 3].map((slot) => (
          <div
            key={slot}
            className="relative aspect-video overflow-hidden rounded-xl border border-white/[0.08] bg-[#07090F]"
          >
            {/* Subtle neon ambient glow */}
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                background:
                  slot % 2 === 0
                    ? 'radial-gradient(circle at 75% 40%, rgba(139,92,246,0.18), transparent 60%)'
                    : 'radial-gradient(circle at 28% 55%, rgba(59,130,246,0.18), transparent 60%)',
              }}
            />

            {/* Sweeping laser scan beam */}
            <div
              aria-hidden="true"
              className="animate-scan-beam pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-transparent via-violet-500/20 to-blue-400/25"
              style={{ animationDelay: `${slot * 0.35}s` }}
            />

            {/* Shimmer sweep */}
            <div
              aria-hidden="true"
              className="animate-shimmer pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.04] to-transparent"
              style={{ animationDelay: `${slot * 0.25}s` }}
            />

            <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-xs text-slate-400">
              <span>Variation 0{slot + 1}</span>
              <span className="font-mono tabular-nums">16:9</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
