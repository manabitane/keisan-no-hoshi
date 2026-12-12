import { useState } from 'react'
import { Link } from 'react-router-dom'
import { learningRecap, type RecapPeriod } from '../../game-engine/learning/learningRecap'
import type { ProgressData } from '../../types/save'

export function FamilyRecap({ progress }: { progress: ProgressData }) {
  const [period, setPeriod] = useState<RecapPeriod>('week')
  const { days, practicedDays, total, correct, example, first, last, partial, breakdown, suggestion } =
    learningRecap(progress, new Date(), period)
  const monthly = period !== 'week'
  return (
    <section aria-labelledby="family-title" className="family-recap">
      <div className="family-periods" role="group" aria-label="集計する期間">
        {(['week', 'month', 'previous'] as const).map(key => (
          <button key={key} type="button" aria-pressed={period === key} onClick={() => setPeriod(key)}>
            {{ week: '7日間', month: '今月', previous: '先月' }[key]}
          </button>
        ))}
      </div>
      <h2 id="family-title" aria-live="polite">
        {monthly ? `${first.getFullYear()}年${first.getMonth() + 1}月の記録（${last.getDate()}日まで）` : '今日までの7日間'}
      </h2>
      {partial && <p className="family-limit">履歴が50回に達しているため、この期間の記録が一部含まれていない可能性があります。</p>}
      {total > 0 ? (
        <>
          <p>練習した日 {practicedDays}日 / {total}問のうち {correct}問正解</p>
          {monthly && <div className="family-weekdays" aria-hidden="true">
            {Array.from('月火水木金土日', day => <span key={day}>{day}</span>)}
          </div>}
          <ol className={monthly ? 'family-month' : ''} aria-label="日ごとの問題数">
            {days.map(({ date, total }, index) => (
              <li key={date.getTime()} className={total ? 'active' : ''}
                style={monthly && index === 0 ? { gridColumnStart: (date.getDay() + 6) % 7 + 1 } : undefined}>
                <span>{monthly ? date.getDate() : `${date.getMonth() + 1}/${date.getDate()}`}</span>
                <strong>{total ? `${total}問` : '－'}</strong>
              </li>
            ))}
          </ol>
          <table>
            <thead><tr><th scope="col">練習した星</th><th scope="col">問題数</th><th scope="col">正解数</th></tr></thead>
            <tbody>{breakdown.map(row => (
              <tr key={row.label}><th scope="row">{row.label}</th><td>{row.total}</td><td>{row.correct}</td></tr>
            ))}</tbody>
          </table>
          {example && (
            <p className="family-prompt">
              <strong>最近の式「{example.label}」での声かけ例</strong>
              「{example.prompt}」
            </p>
          )}
          {suggestion && (
            <div className="family-suggestion">
              <strong>次の練習に</strong>
              <p>{suggestion.review
                ? `「${suggestion.label}」のような式を、ヒントを使いながら一緒に復習してみましょう。`
                : `「${suggestion.label}」に取り組みました。次は同じ星で、短い練習から始めてみましょう。`}</p>
              <Link to={suggestion.href}>{suggestion.name}の{suggestion.review ? '復習' : '3問'}へ</Link>
            </div>
          )}
        </>
      ) : <p>この期間の練習は、保存された履歴にはありません。</p>}
      <small>この端末に残る最新50回までの履歴から集計しています。</small>
    </section>
  )
}
