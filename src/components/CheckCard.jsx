const STATUS = {
  pass: { icon: '✓', style: 'text-lime-300 bg-lime-300/10 border-lime-300/20' },
  warn: { icon: '!', style: 'text-amber-300 bg-amber-300/10 border-amber-300/20' },
  fail: { icon: '×', style: 'text-rose-300 bg-rose-300/10 border-rose-300/20' },
}

export default function CheckCard({ check }) {
  const state = STATUS[check.status] || STATUS.warn
  return (
    <article className="flex gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 transition hover:border-white/15">
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-lg font-bold ${state.style}`} aria-label={check.status}>
        {state.icon}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="font-semibold text-white">{check.title}</h3>
          <span className="rounded-full bg-white/[0.06] px-2.5 py-1 text-xs font-medium text-slate-300">{check.points}/{check.max} pts</span>
        </div>
        <p className="mt-1.5 text-sm leading-6 text-slate-400">{check.message}</p>
      </div>
    </article>
  )
}
