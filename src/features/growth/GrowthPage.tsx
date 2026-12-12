import { useRef, useState, type CSSProperties } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AppShell } from '../../components/common/AppShell'
import { planets, type PlanetId } from '../../data/planets'
import { planetSigns } from '../../data/planetSigns'
import { defaultShipName } from '../../data/shipName'
import { findCourse, growthAreas, shipGrowth, shipTools, type GrowthArea } from '../../game-engine/learning/growth'
import { useSaveData } from '../../hooks/useSaveData'
import { EquippedShip } from '../home/HomePanels'

// Ordered by stage/area. Keep the interactive stars apart even at 320px.
const paths: Record<PlanetId, [number, number][]> = {
  add: [[36, 108], [95, 42], [170, 40], [258, 81], [190, 144], [115, 116]],
  subtract: [[34, 57], [91, 119], [151, 146], [226, 133], [260, 49], [177, 63]],
  multiply: [[32, 117], [91, 148], [152, 132], [218, 146], [267, 90], [225, 33], [156, 51], [87, 32], [34, 52]],
  divide: [[55, 129], [148, 40], [241, 129]],
  decimal: [[35, 95], [101, 40], [112, 131], [186, 139], [197, 45], [261, 91]],
  fraction: [[48, 87], [150, 37], [250, 90], [154, 142]],
}

function rank(node: GrowthArea) {
  return node.strong ? 'とくい' : node.solved ? 'せいかい' : node.attempts ? 'れんしゅうちゅう' : 'これから'
}

function StarChart({ planet }: { planet: PlanetId }) {
  const { saveData } = useSaveData()
  const { facts } = saveData.progress
  const nodes = growthAreas(facts, planet)
  const ship = shipGrowth(facts)
  const [current, setCurrent] = useState(() => nodes.find(node => node.weak)?.id ??
    nodes.find(node => !node.solved)?.id ?? nodes[0].id)
  const [message, setMessage] = useState('')
  const detailRef = useRef<HTMLDivElement>(null)
  const active = nodes.find(node => node.id === current) ?? nodes[0]
  const points = paths[planet]
  const lit = nodes.filter(node => node.solved).length
  return (
    <div className="atlas-layout">
      <section className="atlas-chart" aria-label="せいざ">
        <div className="atlas-chart-heading">
          <h2>{nodes.length === lit ? 'ぜんぶ ひかった！' : 'せいざの ひかり'}</h2>
          <strong>{lit} / {nodes.length}</strong>
        </div>
        <div className="atlas-sky">
          <svg viewBox="0 0 300 180" preserveAspectRatio="none" aria-hidden="true">
            {points.slice(1).map(([x, y], i) => (
              <line key={i} x1={points[i][0]} y1={points[i][1]} x2={x} y2={y}
                className={nodes[i].solved && nodes[i + 1].solved ? 'lit' : ''} />
            ))}
          </svg>
          {nodes.map((node, i) => (
            <button type="button" key={node.id} aria-pressed={node === active}
              aria-label={`${node.name}、${rank(node)}`}
              style={{ left: `${points[i][0] / 3}%`, top: `${points[i][1] / 1.8}%` }}
              className={`atlas-star ${node.strong ? 'strong' : node.solved ? 'lit' : ''}`}
              onClick={() => { setCurrent(node.id); setMessage('') }}>
              <svg viewBox="0 0 52 52" aria-hidden="true">
                <path d="M26 2 34 16 50 20 39 32 41 49 26 42 11 49 13 32 2 20 18 16Z" />
              </svg>
              <span>{i + 1}</span>
            </button>
          ))}
        </div>
        <div className="atlas-legend">
          <span>これから</span><span>せいかい</span><span>とくい</span>
        </div>
        <div ref={detailRef} className="atlas-focus" aria-live="polite">
          <h3>{active.name}</h3>
          <p>{active.attempts ? `といた かず ${active.attempts}もん` : 'さいしょの 1もんに ちょうせん！'}</p>
          <p className="atlas-counts"><span>せいかいした しき {active.solved}こ</span><span>とくいな しき {active.strong}こ</span></p>
          <Link className="atlas-practice" to={active.href}>ここを れんしゅう</Link>
        </div>
      </section>
      <section className="atlas-ship" aria-labelledby="ship-growth">
        <div className="atlas-ship-preview character-window home-character-window">
          <EquippedShip />
          <div>
            <h2 id="ship-growth">{saveData.player?.shipName ?? defaultShipName}ごう</h2>
            <strong>ぜんぶで <span>{ship.correct}もん せいかい</span></strong>
            <p>{ship.next ? `あと ${ship.next.threshold - ship.correct}もんで「${ship.next.name}」` : 'どうぐが そろったよ！'}</p>
          </div>
        </div>
        <h3>うちゅうせんの たんけんどうぐ</h3>
        <div className="atlas-tools">
          {shipTools.map((tool, index) => {
            const open = index < ship.stage
            return (
              <button type="button" key={tool.name} disabled={!open} onClick={() => {
                const found = findCourse(nodes, tool)
                if (found) {
                  setCurrent(found.id)
                  setMessage(`${tool.name}で「${found.name}」を みつけたよ！`)
                  detailRef.current?.scrollIntoView?.({ block: 'nearest' })
                } else {
                  setMessage(['このほしは ぜんぶ いったよ！', 'いまは おさらいする ばしょは ないよ。', 'おなじ しきを べつのひにも といてみよう。'][index])
                }
              }}>
                <strong>{tool.name}</strong><span>{tool.action}</span>
                <small>{open ? 'さがす →' : `${tool.threshold}もんで かいほう`}</small>
              </button>
            )
          })}
        </div>
        <p role="status">{message}</p>
      </section>
    </div>
  )
}

export default function GrowthPage() {
  const { saveData } = useSaveData()
  const [params] = useSearchParams()
  const from = planets.find(item => item.id === params.get('planet'))
  const recent = saveData.progress.history.find(entry => planets.some(item => item.id === entry.planet))
  const [planet, setPlanet] = useState(from ?? planets.find(item => item.id === recent?.planet) ?? planets[0])
  return (
    <AppShell title="せいちょうマップ" className="atlas-page" backTo={from ? `/planet/${from.id}` : '/home'}>
      <nav className="atlas-nav" aria-label="ほしをえらぶ">
        {planets.map(item => (
          <button type="button" key={item.id} aria-pressed={planet.id === item.id} onClick={() => setPlanet(item)}
            style={{ '--surface': item.theme.surface, '--ink': item.theme.text, '--accent': item.theme.primary } as CSSProperties}>
            <b aria-hidden="true">{planetSigns[item.id].symbol}</b>{item.shortName}
          </button>
        ))}
      </nav>
      <StarChart key={planet.id} planet={planet.id} />
      <div className="atlas-return">
        <Link to={`/planet/${planet.id}`}>{planet.shortName}のめにゅー</Link>
        <Link to="/home">ほーむ</Link>
      </div>
    </AppShell>
  )
}
