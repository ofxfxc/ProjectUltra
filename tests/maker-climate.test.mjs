/** @file 地图环境随实际提交的剧情条件切换。重开和读档不需要专用存档段。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { Game, advanceTime } from '../src/engine/index.ts'
import { styles } from '../src/player/index.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { fresh } from '../src/maker/defaults.ts'
import { forecast, freshClimate, climateLimit } from '../src/maker/project/climate.ts'
import { weatherIn } from '../src/maker/project/weather.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { wire, send } from '../src/maker/project/signals.ts'
import { spareWire } from '../src/maker/editor/court.ts'
import { addRoom } from '../src/maker/editor/rooms.ts'
const song = (g, scene = 'world') =>
  styles.score.resolve(g.events, { track: scene }, { game: g, scene }).track

function forecastDraft() {
  const d = fresh()
  d.climate = [
    { ...freshClimate(), kind: 'rain', wind: 45, song: 'quiet' },
    { ...freshClimate(), kind: 'bubbles', when: 'H', song: 'off', fade: 300, wash: 20 },
    { ...freshClimate(), kind: 'petals', when: 'safe', song: 'world' },
  ]
  return d
}
test('房间条件从下往上匹配，复制地图后独立。分配新通道时跳过天气正在监听的开关', () => {
  const d = forecastDraft()
  assert.equal(spareWire(d), 'G')
  const id = addRoom(d, 'pier', 'copy')
  const rows = d.rooms.find((r) => r.id === id).climate
  assert.deepEqual(rows, d.climate)
  rows[1].unless = true
  assert.equal(forecast(rows, () => false).kind, 'bubbles')
  assert.equal(forecast(d.climate, () => false).kind, 'rain')
  assert.equal(forecast(rows, (key) => key === 'safe').kind, 'petals')
  assert.deepEqual(readDraft(d), d)
})

test('预填、过渡、暂停、读档和房间卸载只影响当前地图。没有配置的项目保持原选曲', () => {
  const d = forecastDraft()
  const id = addRoom(d, 'pier', 'blank')
  const make = () => new Game(makeGame(readDraft(d)))
  const g = make(),
    w = g.world
  const f = weatherIn(w)
  assert.equal(f.state.kind, 'rain')
  assert.ok(f.particles.items.length > 0)
  assert.equal(song(g), 'quiet')
  assert.equal(song(g, 'battle'), 'battle')
  assert.equal(song(g, 'boss'), 'boss')
  send(w, 'H', 'on')
  assert.equal(song(g), 'off')
  assert.equal(f.target.kind, 'bubbles')
  advanceTime(g.events, 0.15, 'dialogue')
  assert.equal(f.state.wash, 10)
  advanceTime(g.events, 1, 'battle')
  assert.equal(f.state.wash, 10)
  advanceTime(g.events, 0.15, 'world')
  assert.equal(f.state.wash, 20)
  const saved = g.save()
  w.record({ set: 'safe' })
  assert.equal(song(g), 'world')
  assert.equal(f.target.kind, 'petals')
  assert.ok(w.travel(id, d.rooms[0].map.spawn))
  assert.equal(weatherIn(w), undefined)
  assert.equal(f.scope.disposed, true)
  assert.equal(song(g), 'world')
  const copy = make()
  assert.ok(copy.restore(saved))
  assert.equal(weatherIn(copy.world).state.kind, 'bubbles')
  assert.equal(song(copy), 'off')
  assert.equal(weatherIn(copy.world).state.wash, 20)
  g.dispose()
  copy.dispose()
})
test('环境变化可被插件否决，状态不变时不逐帧重试', () => {
  const d = forecastDraft()
  const g = new Game(makeGame(d)),
    w = g.world
  let vetoed = 0
  g.events.on('user:weather:before', (e) => {
    if (e.data.next.kind === 'bubbles') {
      e.cancel()
      vetoed++
    }
  })
  w.record({ set: wire('H') })
  for (let i = 0; i < 180; i++) advanceTime(g.events, 1 / 60, 'world')
  assert.equal(vetoed, 1)
  assert.equal(song(g), 'quiet')
  assert.equal(weatherIn(w).state.kind, 'rain')
  g.dispose()
})
test('损坏颜色、风速、渐变时间、曲目与条件都能定位到具体规则', () => {
  for (const [k, v] of Object.entries({
    when: 'R',
    unless: 'yes',
    kind: '404',
    wind: 300.5,
    wash: 888,
    tint: 'blue',
    fade: -1,
    song: '../audio',
  })) {
    const d = forecastDraft()
    d.climate[1][k] = v
    assert.throws(() => readDraft(d), new RegExp('climate.1.*' + k))
  }
  const d = forecastDraft()
  d.climate = Array.from({ length: climateLimit + 1 }, freshClimate)
  assert.throws(() => readDraft(d), /climate/)
})
