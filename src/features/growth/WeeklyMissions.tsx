import { Link } from 'react-router-dom'
import { useSaveData } from '../../hooks/useSaveData'
import { useDailyUsage } from '../../hooks/useDailyUsage'
import { weeklyProgress } from '../../game-engine/learning/growth'

export function WeeklyMissions() {
  const { saveData } = useSaveData()
  // The daily usage clock also refreshes this week across a midnight rollover.
  useDailyUsage()
  const { missions, start, end, completed } = weeklyProgress(saveData.progress.history, new Date())
  return (
    <section className="week-missions" aria-labelledby="week-title">
      <div className="week-heading">
        <h2 id="week-title">{completed === missions.length ? 'こんしゅう かんせい！' : 'こんしゅうの めあて'}</h2>
        <span>{start.getMonth() + 1}/{start.getDate()} 〜 {end.getMonth() + 1}/{end.getDate()}</span>
      </div>
      <ul>
        {missions.map(({ label, value, target }) => (
          <li key={label} className={value >= target ? 'achieved' : ''}>
            <strong>{label}</strong>
            <progress aria-label={label} max={target} value={Math.min(value, target)} />
            <span>{value >= target ? 'できた！' : `${value}/${target}`}</span>
          </li>
        ))}
      </ul>
      <Link className="atlas-link" to="/growth">せいちょうマップ<span aria-hidden="true">→</span></Link>
    </section>
  )
}
