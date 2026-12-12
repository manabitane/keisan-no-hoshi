import { learningRecap } from '../../game-engine/learning/learningRecap'
import type { ProgressData } from '../../types/save'

export function FamilyRecap({ progress }: { progress: ProgressData }) {
  const { days, practicedDays, total, correct, example } = learningRecap(progress, new Date())
  return (
    <section aria-labelledby="family-title" className="family-recap">
      <h2 id="family-title">今日までの7日間</h2>
      {total > 0 ? (
        <>
          <p>練習した日 {practicedDays}日 / {total}問のうち {correct}問正解</p>
          <ol aria-label="日ごとの問題数">
            {days.map(({ date, total }) => (
              <li key={date.getTime()} className={total ? 'active' : ''}>
                <span>{date.getMonth() + 1}/{date.getDate()}</span>
                <strong>{total ? `${total}問` : '－'}</strong>
              </li>
            ))}
          </ol>
          {example && (
            <p className="family-prompt">
              <strong>最近の式「{example.label}」での声かけ例</strong>
              「{example.prompt}」
            </p>
          )}
        </>
      ) : <p>練習を終えると、ここに取り組んだ日と問題数が表示されます。</p>}
      <small>この端末に残る最新50回までの履歴から集計しています。</small>
    </section>
  )
}
