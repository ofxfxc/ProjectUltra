/** @file 从新游戏用逐帧输入走完全程。严禁依赖调试跳转、预设标记或直接提交战斗计划。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { StoryUI } from '../src/player/story.ts'
import { theme } from '../src/example/theme.ts'
import { project } from '../src/example/project.ts'

const none = new Set()
// 只观察战斗框中的可见弹体，按来弹方向举盾、在墙前冲刺、侧移避开落弹。
function dodge(a) {
  const keys = new Set()
  if (a.mode === 'dash' && a.bullets.some((s) => s.dash && s.x > a.x && s.x - a.x < 60)) keys.add('ok')
  if (a.mode === 'guard') {
    const shot = a.bullets.find((s) => s.dx * (a.x - s.x) + s.dy * (a.y - s.y) > 0)
    if (shot) {
      if (Math.abs(shot.x - a.x) > 1) keys.add(shot.x > a.x ? 'right' : 'left')
      if (Math.abs(shot.y - a.y) > 1) keys.add(shot.y > a.y ? 'down' : 'up')
    }
  }
  if (a.mode === 'free') keys.add(Math.floor(a.time) % 2 ? 'left' : 'right')
  if (a.mode === 'rail' && a.soul.rails.map)
    keys.add(['right', 'up', 'left', 'down'][Math.floor(a.time) % 4])
  return keys
}
function play(locale, route = 'choir') {
  const snow = route === 'snow',
    peaceful = route === 'dawn' || route === 'choir'
  const g = new Game({ ...project, locale }),
    w = g.world
  const ui = new StoryUI(
    {
      save() {},
      restore() {},
      measureText(s) {
        return { width: /[ -~]/.test(s) ? 12 : 24 }
      },
    },
    theme,
  )
  const rounds = []
  const report = () =>
    [
      w.room.id,
      Math.round(w.hero.x),
      Math.round(w.hero.y),
      w.nearby?.id,
      w.dialogue?.text,
      w.encounter,
      g.battle?.stage,
      g.battle?.cursor,
      g.battle?.combat.enemies[0]?.hp,
      g.battle?.combat.party?.map((a) => a.hp),
    ].join(' / ')
  function frame(held = none, pressed = none) {
    ui.step(g, 1 / 60, held, pressed)
  }
  function press(key = 'ok') {
    const down = new Set([key])
    frame(down, down)
    frame()
  }
  function walk(key, until) {
    const dir = new Set([key])
    for (let n = 0; n < 540; n++) {
      if (until()) return
      if (g.battle || w.dialogue) break
      frame(dir)
    }
    assert.fail('无法继续移动 ' + key + ' ' + report())
  }
  function talk(id) {
    assert.equal(w.nearby?.id, id, report())
    press()
    assert.ok(w.dialogue, report())
  }
  // 台词播放与翻页由实际表现层处理，确认当前选中的可见选项。
  function finish() {
    for (let i = 0; i < 45 && (w.dialogue || ui.playing); i++) {
      press('back')
      if (w.dialogue && !ui.playing) press()
    }
    assert.ok(!w.dialogue && !ui.playing, report())
  }
  function choose(id) {
    const b = g.battle
    const desired = () => b.options[b.cursor]?.id === id
    for (let i = 0; i < 16 && !desired(); i++) press('down')
    // 终乐章会依次封印攻击和魔法，等待解封再出手。
    for (let i = 0; i < 195 && b.stage === 'command' && desired() && b.options[b.cursor].disabled; i++)
      frame()
    assert.ok(desired() && !b.options[b.cursor].disabled, report() + ' option ' + id)
    press()
  }
  function round(...ids) {
    const b = g.battle
    assert.equal(b?.stage, 'command', report())
    rounds.push(w.encounter)
    for (const id of ids) choose(id)
    for (let i = 0; i < 500 && b.stage === 'timing'; i++) {
      if (b.timing.next.at <= b.timing.time + 1 / 60) press()
      else frame()
    }
    assert.equal(b.stage, 'log', report())
    press()
    for (let i = 0; i < 10 && b.stage === 'speech'; i++) press()
    for (let frameId = 0; frameId < 1000 && b.stage === 'wave'; frameId++) {
      frame(w.encounter === 'maestro' ? dodge(b.arena) : none)
    }
    if (b.stage === 'won') press()
    else assert.equal(b.stage, 'command', report())
  }
  talk('guide')
  finish()
  round(1, 0, 0, 1, 0, 0, 4, 0)
  finish()
  assert.ok(w.has('clear'))
  walk('right', () => w.room.id === 'cape')
  walk('right', () => w.hero.x >= 406)
  talk('pair')
  finish()
  round(1, 0, 0, 1, 1, 0, 4, 0)
  round(4, 1, 5, 5)
  finish()
  assert.ok(w.has('joined.prismite'))
  walk('right', () => w.room.id === 'vault')
  walk('right', () => !!w.dialogue)
  finish()
  walk('down', () => w.hero.y >= 350)
  walk('right', () => w.hero.x >= 552)
  walk('up', () => w.hero.y <= 316)
  talk('bell')
  finish()
  assert.ok(w.has('rest'))
  walk('right', () => !!w.dialogue)
  finish()
  round(1, 0, 0, 1, 0, 1, 1, 0, 1)
  round(1, 0, 1, 4, 0, 5)
  finish()
  assert.ok(w.has('sunrise'))
  walk('right', () => w.nearby?.id === 'end')
  talk('end')
  finish()
  assert.ok(w.has('credits'))
  walk('right', () => w.room.id === 'station')
  walk('right', () => !!w.dialogue)
  finish()
  walk('up', () => w.hero.y <= 275)
  walk('right', () => !!g.battle)
  if (snow) {
    round(5, 5, 5)
    round(5, 2, 1, 0, 5)
  } else round(1, 0, 2, 4, 0)
  finish()
  walk('right', () => w.hero.x >= 752)
  walk('down', () => w.hero.y >= 332)
  talk('signalA')
  finish()
  walk('right', () => w.hero.x >= 1082)
  talk('signalB')
  if (snow) {
    press('back')
    press('right')
    press('right')
  }
  finish()
  assert.equal(w.has('frost'), snow)
  assert.ok(w.has('boarding'))
  walk('right', () => !!g.battle)
  round(1, 0, 2, 4, 0)
  round(1, 1, 2, 4, 1)
  finish()
  assert.ok(w.has(snow ? 'lost.sniplet' : 'joined.sniplet'))
  if (!peaceful) {
    walk('right', () => w.hero.x >= 1562)
    talk('rest')
    finish()
  }
  walk('right', () => w.room.id === 'coach')
  if (route === 'choir') {
    walk('right', () => w.hero.x >= 460)
    talk('seat')
    finish()
    assert.ok(w.has('encore'))
  }
  walk('right', () => !!w.dialogue)
  finish()
  if (peaceful) {
    round(1, 0, 3)
    round(1, 0, 2, 5)
    round(1, 0, 2, 4, 0)
  } else {
    for (let i = 0; i < 5; i++) round(0, 0, 0, 0, 0, 0)
    if (snow) round(5, 2, 1, 0, 5)
    else round(0, 0, 0, 0, 0, 0)
  }
  finish()
  assert.ok(w.has(peaceful ? 'duet' : 'broken'), report())
  assert.equal(w.has('lastIce'), snow)
  walk('right', () => !!w.dialogue)
  assert.equal(w.dialogue.scene, route, report())
  finish()
  assert.equal(w.has('choirEnd'), route === 'choir')
  assert.equal(w.has('silentEnd'), snow)
  assert.ok(w.has('depart'))
  walk('right', () => w.room.id === 'pier')
  assert.equal(w.value('battle.wins'), 6)
  if (route === 'choir')
    assert.deepEqual(rounds, [
      'moth',
      'twins',
      'twins',
      'warden',
      'warden',
      'snip',
      'shift',
      'shift',
      'maestro',
      'maestro',
      'maestro',
    ])
  return g.save()
}

for (const [ending, title] of Object.entries({
  choir: '满座',
  dawn: '启程',
  snow: '无声',
  railDark: '徒步',
})) {
  test('从码头开局，连续通关两章，触发「' + title + '」并回港，三种语言存档一致', () => {
    const save = play('zh-CN', ending)
    for (const lang of ['en', 'ja']) assert.deepEqual(play(lang, ending), save)
  })
}
