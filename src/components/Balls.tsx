/** Numbers of a draw or bet. The key is the position because Super Sete repeats numbers. */
export function Balls({ labels, size = 'medium' }: { labels: string[]; size?: 'large' | 'medium' }) {
  const rows = labels.length > 20 ? ' balls--ten' : labels.length >= 10 ? ' balls--five' : labels.length === 7 ? ' balls--seven' : ''
  return (
    <ol className={`balls balls--${size}${rows}`}>
      {labels.map((text, index) => <li key={index} style={{ '--i': index } as React.CSSProperties}>{text}</li>)}
    </ol>
  )
}

export function Extras({ x, t }: { x?: string; t?: number[] }) {
  if (!x && !t) return null
  return <p className="extras">{t ? <>Trevos <strong>{t.join(' e ')}</strong></> : <strong>{x}</strong>}</p>
}
