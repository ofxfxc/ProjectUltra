import test from 'node:test'
import assert from 'node:assert/strict'
import { Encounter, Game } from '../src/engine/index.ts'
const hero = (id) => ({ id, name: id, hp: 90, attack: 80, skills: [] })
const foe = (id, extra = {}) => ({ id, name: id, hp: 48, acts: [{ name: 'ask', mercy: 100 }], ...extra })
const wave = () => ({ duration: 0.1, box: { left: 5, right: 148, top: 10, bottom: 220 } })
const step = (b, dt = 0, ...keys) => b.step(dt, new Set(), new Set(keys))
const hit = (b) => {
  b.choose(0)
  b.choose(0)
  step(b, b.timing.next.at, 'ok')
  assert.equal(b.stage, 'log')
}
const skip = (b) => step(b, 0, 'ok')
function lineup(setup) {
  return new Encounter(
    { enemies: [foe('first'), foe('second', { reserve: true })], waves: [wave], setup },
    [hero('a'), hero('b')],
  )
}
test('开场换阵、换人范围、上场个体的装配、暂离清理与再次登场的记忆', () => {
  const trace = []
  let n = 0
  const enemy = foe('waiting', {
    reserve: true,
    setup({ scope, agent }) {
      trace.push('ready ' + agent.id)
      agent.memory.set('times', ++n)
      return scope.own(() => trace.push('rest'))
    },
  })
  const b = new Encounter(
    {
      enemies: [foe('lead'), enemy],
      waves: [wave],
      setup(b) {
        b.scope.on('enemy:enter', (e) => trace.push('in ' + e.target))
        b.scope.on('enemy:withdraw', (e) => trace.push('out ' + e.target))
        b.scope.on('enemy:leave', () => trace.push('gone'))
        b.scope.on('lineup:change', (e) => trace.push('change ' + e.data.point))
        b.lineup.request({ party: { withdraw: ['a'] }, enemy: { enter: ['waiting'] } }, 'opening')
      },
    },
    [hero('a'), hero('b')],
  )
  assert.equal(b.combat.actor, 1)
  assert.deepEqual(trace, ['in lead', 'ready waiting', 'in waiting', 'change opening'])
  const one = b.enemies[1]
  const q = b.lineup.request({ enemy: { withdraw: ['waiting'] } })
  assert.equal(q.status, 'pending')
  step(b)
  assert.equal(q.status, 'applied')
  assert.ok(one.scope.disposed)
  assert.deepEqual(trace.slice(-3), ['out waiting', 'rest', 'change menu'])
  b.lineup.request({ enemy: { enter: ['waiting'] } })
  step(b)
  assert.equal(b.enemies[1].agent, one.agent)
  assert.notEqual(b.enemies[1].scope, one.scope)
  assert.equal(one.agent.memory.get('times'), 2)
  assert.equal(b.combat.enemies[1].outcome, undefined)
  assert.deepEqual(b.events.diagnostics.issues, [])
  b.dispose()
  assert.equal(trace.filter((s) => s === 'rest').length, 2)
})
test('最后一个敌人离场的回调能叫来新实例。击中和退场仍对准原实例，只有援军出招', () => {
  let ticket
  const b = new Encounter(
    {
      enemies: [
        foe('a', {
          setup({ scope, battle }) {
            scope.on('enemy:leave', () => {
              ticket = battle.lineup.request({ enemy: { add: [foe('b')] } })
            })
          },
        }),
      ],
      waves: [wave],
    },
    [hero('red')],
  )
  hit(b)
  assert.equal(b.combat.phase, 'won')
  assert.equal(ticket.status, 'pending')
  assert.equal(b.enemies.length, 1)
  skip(b)
  assert.equal(ticket.status, 'applied')
  assert.deepEqual(ticket.result.enemy.entered, [1])
  assert.equal(b.stage, 'wave')
  assert.equal(b.combat.phase, 'wave')
  assert.equal(b.enemies[1].agent.id, 'b')
  assert.deepEqual(
    b.intents.map((i) => i.source),
    [1],
  )
  step(b, 0.6)
  assert.equal(b.stage, 'command')
  b.choose(0)
  assert.deepEqual(
    b.options.map((o) => o.id),
    [1],
  )
  b.choose(0)
  step(b, b.timing.next.at, 'ok')
  skip(b)
  assert.equal(b.stage, 'won')
  assert.equal(b.lineup.request({ enemy: { enter: [0] } }).status, 'closed')
  assert.deepEqual(b.events.diagnostics.issues, [])
  b.dispose()
})
test('半轮请求延迟到演出之后，波次中的请求等到上一波状态落地。失效请求和取消不影响其他批次', () => {
  const b = lineup()
  const disposed = b.scope.fork()
  const cancel = b.lineup.request({ enemy: { enter: [1] } }, 'next', disposed)
  disposed.dispose()
  assert.equal(cancel.status, 'cancelled')
  b.choose(5)
  const q = b.lineup.request({ party: { withdraw: ['a'] }, enemy: { enter: [1] } }, 'opposition')
  const invalid = b.lineup.request({ party: { withdraw: ['b'] } }, 'opposition')
  let issue
  b.scope.on('lineup:reject', (e) => {
    issue = e.data.issue
  })
  step(b)
  assert.equal(q.status, 'pending')
  b.choose(5)
  skip(b)
  assert.equal(q.status, 'applied')
  assert.equal(invalid.status, 'invalid')
  assert.equal(issue.code, 'lineup')
  assert.equal(b.combat.actor, -1)
  assert.ok(!b.combat.party[0].defending)
  const back = b.lineup.request({ party: { enter: ['a'], add: [hero('c')] } })
  step(b, 0.05)
  assert.equal(back.status, 'pending')
  step(b, 1)
  assert.equal(back.status, 'applied')
  assert.deepEqual(b.combat.fielded, [0, 1, 2])
  assert.equal(b.combat.actor, 0)
  assert.equal(b.combat.round, 1)
  assert.equal(b.lineup.pending, 0)
  b.dispose()
})
test('提交前可改写和否决。监听中新排队的调动只在下一次边界执行，撤销和关闭保留真实票据', () => {
  const b = lineup()
  const first = b.lineup.request({ party: { withdraw: [0] } })
  const second = b.lineup.request({ enemy: { enter: [1] } })
  let last
  b.scope.on('lineup:before', (e) => {
    if (e.data.ticket === first) e.data.changes = { party: { withdraw: [1] } }
    if (e.data.ticket === second) e.cancel()
  })
  b.scope.on('lineup:change', (e) => {
    if (e.data.ticket === first) last = b.lineup.request({ party: { enter: [1] } })
  })
  step(b)
  assert.equal(first.status, 'applied')
  assert.equal(second.status, 'cancelled')
  assert.deepEqual(b.combat.fielded, [0])
  assert.equal(last.status, 'pending')
  step(b)
  assert.deepEqual(b.combat.fielded, [0, 1])
  const pending = b.lineup.request({ party: { withdraw: [1] } }, 'opposition')
  b.dispose()
  assert.equal(pending.status, 'closed')
  assert.equal(b.lineup.pending, 0)
  assert.deepEqual(b.events.diagnostics.issues, [])
})

test('候场与暂离的敌人不参加招募，不改变其余敌人的和平结局。临时援军不写回地图队伍', () => {
  const spec = {
    enemies: [foe('x'), foe('unused', { recruit: 'unused', reserve: true })],
    waves: [wave],
    setup(b) {
      b.lineup.request({ party: { add: [hero('visit')] } }, 'opening')
    },
  }
  const g = new Game({
    id: 'one',
    heroes: [hero('p')],
    items: [],
    recruits: { unused: { name: 'unused', need: 1 } },
    encounters: { duo: spec },
    rooms: [
      {
        id: 'deck',
        spawn: { x: 50, y: 60 },
        npcs: [
          {
            id: 'npc',
            name: 'n',
            x: 86,
            y: 60,
            lines: [{ text: '', auto: true, encounter: 'duo', onSpare: 'peace', onDefeat: 'sad' }],
          },
        ],
      },
    ],
  })
  g.world.interact('npc')
  step(g)
  const b = g.battle
  assert.ok(b)
  assert.equal(b.combat.party.length, 2)
  assert.ok(b.submit({ kind: 'act', target: 0, index: 0 }))
  assert.ok(b.submit({ kind: 'spare', target: 0 }))
  skip(g)
  assert.equal(b.stage, 'won')
  skip(g)
  assert.equal(g.party.length, 1)
  assert.ok(g.world.has('peace'))
  assert.equal(g.world.has('sad'), false)
  assert.deepEqual(g.events.diagnostics.issues, [])
  g.dispose()
})

test('新增敌人的招募条目必须属于当前项目，不能在胜利时写进不存在的图鉴项目', () => {
  const g = new Game({
    id: 'r',
    heroes: [hero('a')],
    items: [],
    encounters: { door: { enemies: [foe('one')], waves: [wave] } },
    rooms: [{ id: 'r', spawn: { x: 72, y: 90 } }],
  })
  const b = g.encounter('door')
  assert.equal(b.lineup.request({ enemy: { enter: [0] } }, 'opening').status, 'invalid')
  const ticket = b.lineup.request({ enemy: { add: [foe('ghost', { recruit: 'unknown' })] } })
  step(b)
  assert.equal(ticket.status, 'invalid')
  assert.equal(b.enemies.length, 1)
  assert.equal(b.combat.enemies.length, 1)
  assert.equal(g.events.diagnostics.issues.at(-1).code, 'lineup')
  g.dispose()
})
