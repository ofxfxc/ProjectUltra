import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, World } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'

const npc = {
  id: 'station',
  name: '检票',
  x: 70,
  y: 70,
  lines: [
    {
      text: '',
      auto: true,
      encounter: 'meet',
      onSpare: 'peace',
      onDefeat: 'violence',
      onFreeze: 'ice',
      onPacify: 'hush',
    },
    { text: '只剩一座冰雕。', requires: 'ice' },
  ],
}
const room = { id: 'r', spawn: { x: 50, y: 70 }, npcs: [npc] }
const gameData = {
  ...project,
  recruits: { prismite: project.recruits.prismite },
  rooms: [room],
  encounters: {
    meet: {
      ...project.encounters.moth,
      tp: 100,
      enemies: [
        {
          name: '幼蝶',
          hp: 20,
          recruit: 'prismite',
          acts: [{ name: '招手', mercy: 100, perform: () => ({ fatigue: 100 }) }],
        },
      ],
    },
  },
}
const press = (g) => g.step(1 / 60, new Set(), new Set(['ok']))
const restore = (g) => {
  const out = new Game(gameData)
  assert.ok(out.restore(JSON.parse(JSON.stringify(g.save()))))
  return out
}
function play(g, keys) {
  press(g)
  assert.ok(g.battle)
  for (const k of keys) g.battle.choose(k)
  if (g.battle.stage === 'timing') g.step(0.975, new Set(), new Set(['ok']))
  assert.equal(g.battle.stage, 'log')
  press(g)
  assert.equal(g.battle.stage, 'won')
  press(g)
}
test('剧情按稳定 ID 跨场累计饶恕和安抚，后来击败同种会永久失去它。战斗练习不记账', () => {
  const instance = new Game(gameData)
  assert.equal(instance.recruits[0].state, 'unknown')
  const spar = instance.encounter('meet')
  for (const k of [1, 0, 0, 4, 0, 5]) spar.choose(k)
  assert.equal(spar.combat.phase, 'won')
  assert.equal(instance.world.value('battle.wins'), 0)
  play(instance, [1, 0, 0, 4, 0, 5])
  assert.equal(instance.recruits[0].state, 'met')
  assert.equal(instance.recruits[0].spared, 1)
  const second = restore(instance)
  play(second, [1, 0, 0, 5, 2, 2, 0])
  assert.equal(second.recruits[0].pacified, 1)
  assert.equal(second.recruits[0].state, 'joined')
  assert.ok(second.world.has('joined.prismite'))
  assert.ok(second.world.has('peace'))
  assert.ok(second.world.has('hush'))
  const third = restore(second)
  play(third, [0, 0, 5, 5])
  assert.equal(third.recruits[0].state, 'lost')
  assert.equal(third.recruits[0].defeated, 1)
  assert.ok(!third.world.has('joined.prismite'))
  assert.ok(third.world.has('lost.prismite'))
  play(third, [1, 0, 0, 4, 0, 5])
  assert.equal(third.recruits[0].state, 'lost')
  assert.equal(third.world.value('battle.wins'), 4)
  assert.equal(second.recruits[0].state, 'joined')
})

test('冻结和普通击败分别统计，冻结后立即跳转到专属后续台词，不因读档重复发放奖励', () => {
  const g = new Game(gameData)
  play(g, [5, 2, 1, 0, 5])
  assert.equal(g.world.dialogue.text, '只剩一座冰雕。')
  const copy = restore(g)
  assert.equal(copy.recruits[0].frozen, 1)
  assert.equal(copy.recruits[0].defeated, 0)
  assert.equal(copy.world.value('battle.frozen'), 1)
  assert.ok(copy.world.has('violence'))
  assert.ok(!copy.world.has('peace'))
  assert.throws(() => new Game({ ...gameData, recruits: {} }), /招募/)
  assert.throws(() => new Game({ ...gameData, recruits: { prismite: { name: 'X', need: 0 } } }), /门槛/)
})

test('嵌套 all、any、not 支持条件选项。视图用连续下标，存档记录原始分支下标', () => {
  const w = new World([
    {
      ...room,
      npcs: [
        {
          ...npc,
          lines: [
            { auto: true, text: '', set: 'key', add: { score: 3 } },
            { text: '跳过无选项的整行', choices: [{ text: '不可见', requires: 'missing' }] },
            {
              text: '你的决定',
              choices: [
                { text: '未解锁', unless: 'key' },
                {
                  text: '通过',
                  when: {
                    all: [
                      { flag: 'key' },
                      { any: [{ variable: 'score', min: 4 }, { not: { variable: 'score', max: 2 } }] },
                    ],
                  },
                  set: 'gate',
                },
                { text: '隐藏', when: { variable: 'score', max: 2 } },
                { text: '停留', set: 'stay', lines: [{ text: '小心！' }] },
              ],
            },
          ],
        },
      ],
    },
  ])
  press(w)
  assert.deepEqual(
    w.dialogue.choices.map((c) => c.text),
    ['通过', '停留'],
  )
  w.step(0, new Set(), new Set(['right']))
  assert.equal(w.dialogue.selected, 1)
  assert.deepEqual(w.save().conversation.path, [[2, 3]])
  assert.equal(w.restore(w.save()), true)
  assert.equal(w.dialogue.selected, 1)
  press(w)
  assert.ok(w.has('stay'))
  assert.equal(w.dialogue.text, '小心！')
  assert.equal(w.value('score'), 3)
  assert.ok(!w.has('gate'))
})
