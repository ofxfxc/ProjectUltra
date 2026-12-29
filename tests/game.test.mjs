import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Encounter, Game } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'

const none = new Set()
const press = (game, key = 'ok') => game.step(1 / 60, none, new Set([key]))
const move = (game, seconds, key) => game.step(seconds, new Set([key]), none)
const snapshot = (game) => JSON.parse(JSON.stringify(game.save()))

// 只通过菜单选项及公开输入提交指令，不改写战斗内部状态。
function choose(battle, ...names) {
  for (const name of names) {
    const index = battle.options.findIndex((option) => option.text === name)
    assert.notEqual(index, -1, '当前菜单中没有 ' + name)
    battle.choose(index)
  }
}

function enterMoth(game) {
  press(game)
  assert.equal(game.world.dialogue.choices[0].text, '开始战斗')
  press(game)
  assert.equal(game.world.encounter, 'moth')
  assert.equal(game.battle.stage, 'command')
  return game.battle
}

function finishWave(game) {
  const battle = game.battle
  assert.equal(battle.stage, 'log')
  press(game)
  assert.equal(battle.stage, 'wave')
  const limit = Math.ceil(battle.waveFrame.span * 60) + 1
  for (let i = 0; i < limit && battle.stage === 'wave'; i++) game.step(1 / 60, none, none)
  assert.equal(battle.stage, 'command')
  assert.equal(battle.arena, undefined)
}

function confirmWin(game) {
  assert.equal(game.battle.stage, 'log')
  press(game)
  assert.equal(game.battle.stage, 'won')
  assert.equal(press(game), 'won')
  assert.equal(game.battle, undefined)
}

test('指令界面可循环移动、逐级返回、撤销队员行动并提示资源不足', () => {
  const events = []
  const game = new Game(project, (event) => events.push(event))
  const battle = enterMoth(game)
  assert.deepEqual(
    battle.options.map((o) => o.text),
    ['攻击', '行动', '魔法', '道具', '饶恕', '防御'],
  )
  press(game, 'left')
  assert.equal(battle.cursor, 5)
  press(game)
  assert.equal(battle.combat.actor, 1)
  press(game, 'back')
  assert.equal(battle.combat.actor, 0)
  choose(battle, '魔法', '星刃', '棱镜蝶')
  assert.equal(battle.combat.plans.length, 0)
  assert.match(battle.message, /TP/)
  press(game, 'back')
  assert.equal(battle.stage, 'detail')
  press(game, 'back')
  assert.equal(battle.stage, 'command')
  assert.equal(battle.cursor, 2)
  choose(battle, '行动', '棱镜蝶')
  assert.deepEqual(
    battle.options.map((o) => o.text),
    ['模仿振翅', '观察'],
  )
  press(game, 'down')
  press(game)
  assert.deepEqual(battle.combat.plans[0].command, { kind: 'act', target: 0, index: 1 })
  assert.ok(events.includes('move') && events.includes('ok'))
})

test('示例流程可拒绝邀约、点亮信标、饶恕敌人、往返两张地图并记录剧情进度', () => {
  const game = new Game(project)
  assert.equal(game.world.followers.length, 2)
  press(game)
  press(game, 'right')
  press(game)
  assert.equal(game.battle, undefined)
  assert.equal(game.world.dialogue, undefined)
  move(game, 1.5, 'left')
  assert.equal(game.world.nearby.id, 'lamp')
  press(game)
  press(game)
  assert.ok(game.world.has('lit'))
  press(game)
  move(game, 1.5, 'right')
  const moth = enterMoth(game)
  choose(moth, '行动', '棱镜蝶', '模仿振翅', '行动', '棱镜蝶', '模仿振翅', '饶恕', '棱镜蝶')
  assert.equal(moth.combat.enemies[0].spared, true)
  confirmWin(game)
  assert.ok(game.world.has('clear'))
  assert.match(game.world.dialogue.text, /海岬/)
  press(game)
  move(game, 4, 'right')
  assert.equal(game.world.room.id, 'cape')
  move(game, 2.75, 'right')
  press(game)
  press(game)
  const twins = game.battle
  assert.equal(game.world.encounter, 'twins')
  choose(twins, '行动', '幼蝶 1', '引路', '饶恕', '幼蝶 1', '行动', '幼蝶 2', '引路')
  finishWave(game)
  choose(twins, '饶恕')
  assert.deepEqual(
    twins.options.map((o) => o.id),
    [1],
    '已离场目标不占菜单位置，保留剩余目标的原始 ID',
  )
  choose(twins, '幼蝶 2', '防御', '防御')
  confirmWin(game)
  assert.ok(twins.combat.enemies.every((e) => e.spared && e.hp === e.maxHp))
  assert.ok(game.world.has('pairDone'))
  press(game)
  move(game, 4, 'left')
  assert.equal(game.world.room.id, 'pier')
  const loaded = new Game(project)
  assert.ok(loaded.restore(snapshot(game)))
  for (const flag of ['lit', 'clear', 'pairDone']) assert.ok(loaded.world.has(flag))
})

test('使用道具、多人判定和受击后，仅胜利才带回队员 HP 与背包数量', () => {
  const events = []
  const game = new Game(project, (event) => events.push(event))
  assert.ok(game.restore({ ...game.save(), hp: [1, 60, 72] }))
  const battle = enterMoth(game)
  const checkpoint = snapshot(game)
  choose(battle, '道具', '苹果派', '洛伊', '攻击', '棱镜蝶', '攻击', '棱镜蝶')
  const perfect = (actor) => {
    assert.equal(battle.stage, 'timing')
    assert.equal(battle.attacker, actor)
    game.step(battle.timing.next.at - battle.timing.time, none, new Set(['ok']))
  }
  perfect(1)
  perfect(2)
  assert.equal(battle.combat.enemies[0].hp, 172 - 46 - 23)
  assert.equal(battle.combat.party[0].hp, 51)
  assert.equal(battle.combat.items[0].count, 2)
  finishWave(game)
  assert.equal(battle.round, 1)
  assert.ok(events.includes('hit'))
  assert.ok(battle.combat.party[0].hp < 51)
  assert.deepEqual(snapshot(game), checkpoint)
  const loaded = new Game(project)
  assert.ok(loaded.restore(snapshot(game)))
  assert.equal(loaded.battle.stage, 'command')
  assert.equal(loaded.battle.round, 0)
  assert.equal(loaded.battle.combat.items[0].count, 3)
  assert.equal(loaded.battle.combat.party[0].hp, 1)
  choose(battle, '攻击', '棱镜蝶', '攻击', '棱镜蝶', '攻击', '棱镜蝶')
  for (const actor of [0, 1, 2]) perfect(actor)
  confirmWin(game)
  assert.ok(events.includes('win'))
  assert.deepEqual(
    game.save().hp,
    battle.combat.party.map((h) => h.hp),
  )
  assert.deepEqual(game.save().items, [2, 2])
  assert.ok(loaded.restore(snapshot(game)))
  assert.equal(loaded.battle, undefined)
  assert.deepEqual(loaded.save(), game.save())
  assert.deepEqual(new Game(project).save().hp, [90, 110, 72])
  assert.equal(project.items[0].count, 3)
})

test('失败返回探索，丢弃本轮消耗，不触发胜利分支，允许重试', () => {
  const lethal = () => ({
    box: { left: 0, top: 0, right: 100, bottom: 100 },
    duration: 1,
    pattern(arena) {
      if (arena.time === 0) arena.emit({ x: 50, y: 50, dx: 0, dy: 0, damage: 100 })
    },
  })
  const game = new Game({
    ...project,
    heroes: [{ ...project.heroes[0], hp: 1, maxHp: 10 }],
    encounters: { moth: { ...project.encounters.moth, waves: [lethal] } },
  })
  const before = snapshot(game)
  const battle = enterMoth(game)
  choose(battle, '道具', '苹果派', '洛伊')
  assert.equal(battle.combat.items[0].count, 2)
  press(game)
  assert.equal(battle.stage, 'wave')
  game.step(project.battleRules.transition.enter, none, none)
  assert.equal(battle.arena.time, 0)
  game.step(1 / 60, none, none)
  assert.equal(battle.stage, 'lost')
  assert.equal(press(game), 'lost')
  assert.equal(game.battle, undefined)
  assert.deepEqual(snapshot(game), before)
  assert.notEqual(enterMoth(game), battle)
})

test('独立训练实例不覆盖剧情战斗，存档校验失败时保留进行中的战斗', () => {
  const game = new Game(project)
  const battle = enterMoth(game)
  choose(battle, '防御')
  const before = snapshot(game)
  const guardTP = battle.combat.availableTP
  assert.equal(guardTP, 16)
  const practice = game.encounter('twins')
  choose(practice, '魔法', '星刃', '幼蝶 1')
  assert.equal(practice.combat.availableTP, 6)
  assert.equal(battle.combat.availableTP, guardTP)
  for (const invalid of [
    { project: 'other' },
    { version: 2 },
    { hp: [0, 0, 0] },
    { hp: [91, 1, 1] },
    { items: [-1, 2] },
    { items: [0.5, 2] },
    { world: { ...before.world, room: 'unknown' } },
  ]) {
    assert.equal(game.restore({ ...before, ...invalid }), false)
    assert.equal(game.battle, battle)
    assert.equal(game.battle.combat.actor, 1)
    assert.deepEqual(snapshot(game), before)
  }
})

test('无可用魔法或道具时仍能选令，缺失遭遇和空波次给出错误', () => {
  const battle = new Encounter(project.encounters.moth, [{ ...project.heroes[0], skills: [] }])
  for (const name of ['魔法', '道具']) {
    choose(battle, name)
    assert.equal(battle.stage, 'command')
    assert.match(battle.message, /没有可选项/)
  }
  choose(battle, '防御')
  assert.equal(battle.stage, 'log')
  battle.step(2.5, none, none)
  assert.equal(battle.stage, 'wave')
  assert.throws(() => new Game(project).encounter('missing'), /未知遭遇/)
  assert.throws(() => new Encounter({ ...project.encounters.moth, waves: [] }, project.heroes), /波次/)
})

test('自定义行动读取结算时的敌方状态并覆盖反馈', () => {
  const game = new Game(project)
  const b = game.encounter('moth')
  choose(b, '行动', '棱镜蝶', '观察', '防御', '防御')
  assert.equal(b.combat.enemies[0].mercy, 20)
  assert.match(b.log[0], /模仿振翅/)
  game.party[0].skills[0].effect.damage = 999
  assert.equal(new Game(project).party[0].skills[0].effect.damage, 52)
})

test('旧存档指向已删除的遭遇时拒绝载入且不改变地图进度', () => {
  const old = new Game(project)
  enterMoth(old)
  const current = new Game({ ...project, encounters: { twins: project.encounters.twins } })
  const before = current.save()
  assert.equal(current.restore(snapshot(old)), false)
  assert.deepEqual(current.save(), before)
})
