import { Aperture } from 'lucide-react';

interface NavbarProps {
  onCreateClick: () => void;
}

export function Navbar({ onCreateClick }: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 h-16 border-b border-white/[0.07] bg-[#06070B]/88 backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        <a
          href="#top"
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-base font-bold tracking-tight text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-500 sm:text-lg"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-blue-600 shadow-[0_0_20px_rgba(139,92,246,0.38)]">
            <Aperture className="h-4 w-4 text-white" aria-hidden="true" />
          </span>
          <span className="hidden sm:inline">AYUB AI THUMBNAIL STUDIO</span>
          <span className="sm:hidden">AYUB AI STUDIO</span>
        </a>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 text-sm font-medium text-slate-300 md:flex"
        >
          <a
            href="#studio"
            className="shrink-0 whitespace-nowrap py-1 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-500"
          >
            Studio
          </a>
          <a
            href="#styles"
            className="shrink-0 whitespace-nowrap py-1 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-500"
          >
            Styles
          </a>
          <a
            href="#history"
            className="shrink-0 whitespace-nowrap py-1 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-500"
          >
            History
          </a>
          <a
            href="#guide"
            className="shrink-0 whitespace-nowrap py-1 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-500"
          >
            Guide
          </a>
        </nav>

        {/* Zone 3: Single primary action */}
        <button
          type="button"
          onClick={onCreateClick}
          className="min-h-[40px] shrink-0 cursor-pointer whitespace-nowrap rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-[0_0_24px_rgba(124,58,237,0.35)] transition duration-150 hover:from-violet-500 hover:to-blue-500 hover:shadow-[0_0_28px_rgba(59,130,246,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 active:scale-[0.98]"
        >
          Create Now
        </button>
      </div>
    </header>
  );
}
