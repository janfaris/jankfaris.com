import { useEffect, type CSSProperties } from 'react'
import type { Lang } from '../content'
import { gateLines, gates } from './copy'

/** The build it blocked, step by step: where the dot is, how many checks have passed, and which line is showing. */
const steps = [
  { at: 0, passed: 0, line: 0, ms: 700 },
  { at: 0, passed: 1, line: 1, ms: 1100 },
  { at: 1, passed: 1, line: 1, ms: 800 },
  { at: 1, passed: 1, line: 2, ms: 5200, blocked: true },
  { at: 1, passed: 2, line: 3, ms: 1100 },
  { at: 2, passed: 2, line: 3, ms: 500 },
  { at: 3, passed: 3, line: 3, ms: 550 },
  { at: 4, passed: 4, line: 3, ms: 550 },
  { at: 5, passed: 5, line: 3, ms: 0 },
] as const
const idle = { at: -.5, passed: 0, line: 0 } as const

export function Gate({ lang, step, onStep, replay }: { lang: Lang; step: number | null; onStep(step: number): void; replay: string }) {
  useEffect(() => {
    if (step === null || step >= steps.length - 1) return
    const timer = setTimeout(() => onStep(step + 1), steps[step].ms)
    return () => clearTimeout(timer)
  }, [step, onStep])

  const now = step === null ? idle : steps[step], blocked = 'blocked' in now
  return <>
    <div className="c-gate" data-part="gate" style={{ '--at': now.at } as CSSProperties}>
      {gates.map((gate, i) => (
        <div key={gate.what.en} className={i < now.passed ? 'is-pass' : blocked && i === now.at ? 'is-blocked' : undefined}>
          <b>{gate.big[lang]}</b>
          <span>{gate.what[lang]}</span>
        </div>
      ))}
      <i />
    </div>
    <div className="c-gate-foot">
      <p role="status">{gateLines[lang][now.line]}</p>
      <button type="button" data-part="replay" onClick={() => onStep(0)}>{replay}</button>
    </div>
  </>
}
