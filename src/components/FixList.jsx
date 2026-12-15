export default function FixList({ checks }) {
  const fixes = checks
    .filter((check) => check.fix)
    .map((check) => ({ ...check, gain: check.max - check.points }))
    .sort((a, b) => b.gain - a.gain)

  return (
    <section className="rounded-3xl border border-white/[0.08] bg-panel/70 p-5 sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-lime-300">Next steps</p>
          <h2 className="mt-1 text-xl font-semibold text-white">How to fix</h2>
        </div>
        <span className="rounded-full border border-lime-300/15 bg-lime-300/[0.07] px-3 py-1.5 text-xs text-lime-200">Sorted by points gained</span>
      </div>
      {fixes.length === 0 ? (
        <p className="rounded-xl bg-lime-300/[0.06] p-4 text-sm text-lime-100">Great work — there are no outstanding fixes in this rubric.</p>
      ) : (
        <ol className="space-y-3">
          {fixes.map((item) => (
            <li key={item.id} className="flex gap-3 rounded-xl border border-white/[0.06] bg-black/10 p-4">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-lime-300/10 text-xs font-bold text-lime-200">{item.gain}</span>
              <div>
                <p className="text-sm leading-6 text-slate-200">{item.fix.replace(/\s*[—-]\s*https:\/\/choosealicense\.com/, '')}</p>
                {item.id === 'license' && <a className="mt-1 inline-block text-xs text-lime-300 underline decoration-lime-300/30 underline-offset-4 hover:text-lime-200" href="https://choosealicense.com" target="_blank" rel="noreferrer">Explore license options</a>}
                <p className="mt-1 text-xs text-slate-500">Up to +{item.gain} pts</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
