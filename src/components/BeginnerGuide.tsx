export function BeginnerGuide() {
  const steps = [
    {
      num: '01',
      title: 'Enter Your Title & Short Text',
      body: 'Paste your YouTube title and pick 2–4 punchy words for the thumbnail. Short bold text stays readable on small phone screens.',
    },
    {
      num: '02',
      title: 'Add a Photo & Choose Style',
      body: 'Optionally upload a clear portrait photo and pick one of the 6 signature lighting moods—from Dark Documentary to Viral MrBeast Style.',
    },
    {
      num: '03',
      title: 'Preview, Refine & Download PNG',
      body: 'Compare all 4 16:9 variations side by side, tweak font glow or framing in the live editor, and download crisp 1280×720 PNGs.',
    },
  ];

  return (
    <section
      id="guide"
      className="mx-auto max-w-7xl border-t border-white/[0.07] px-4 py-14 sm:px-6 lg:px-8"
    >
      <div className="mb-10 max-w-2xl">
        <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Simple Workflow for Every Creator
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          Built so beginners can launch high-contrast, mobile-ready YouTube thumbnails in under a minute without complex editing software.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {steps.map((step) => (
          <div
            key={step.num}
            className="rounded-2xl border border-white/[0.07] bg-[#0D1019] p-6 transition-colors hover:border-violet-400/35"
          >
            <div className="font-mono text-sm font-semibold text-blue-400 tabular-nums">
              {step.num}
            </div>
            <h3 className="mt-3 text-lg font-bold text-white">{step.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              {step.body}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
