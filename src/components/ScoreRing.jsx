export default function ScoreRing({ score, animated = true }) {
  return (
    <div className={`score-ring ${animated ? 'score-ring-animated' : ''}`} style={{ '--score': `${score}%` }} aria-label={`Score: ${score} out of 100`}>
      <div className="score-ring-inner">
        <span className="text-5xl font-bold tracking-tight text-white">{score}</span>
        <span className="mt-1 text-xs uppercase tracking-[0.2em] text-slate-400">out of 100</span>
      </div>
    </div>
  )
}
