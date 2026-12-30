import test from 'node:test'
import assert from 'node:assert/strict'
import { Encounter, cursorPoint } from '../src/engine/index.ts'
import {
  menuHit,
  layers,
  styles,
  drawBattle,
  playerMessages,
  enemyPlacement,
  layoutBubble,
  captionSpace,
} from '../src/player/index.ts'
import { I18n } from '../src/engine/index.ts'
const enemies = ['east', 'west', 'north'].map((id) => ({
  id,
  hp: 100,
  name: '通往车站的临时线路 · 代行巴士第一百三十一号',
  acts: [],
}))
const hero = {
  name: '旅客',
  attack: 5,
  hp: 10,
  skills: [{ name: '点灯', cost: 17, effect: { heal: 3 } }],
}
const skin = { colors: ['#fff'], drawParty() {}, drawEnemy() {}, background() {} }
function fresh(locale, foes = enemies) {
  const b = new Encounter(
    { enemies: foes, waves: [() => ({})], tp: 50 },
    [hero],
    [],
    undefined,
    new I18n(locale, playerMessages),
  )
  const printed = [],
    rows = [],
    columns = [],
    aim = []
  const c = new Proxy(
    {
      globalAlpha: 1,
      font: '12px',
      measureText(t) {
        return { width: [...t].length * parseInt(this.font) }
      },
      fillText(value, x, y) {
        printed.push({ value, x, y })
      },
    },
    { get: (t, k) => t[k] ?? (() => {}) },
  )
  const draw = () => drawBattle(c, b, 1, skin)
  layers.target.wrap(b.scope, (view, next) => {
    rows.push(view)
    next()
  })
  layers.stat.wrap(b.scope, (view, next) => {
    columns.push(view)
    next()
  })
  layers.aim.wrap(b.scope, (v) => {
    aim.push(v.index)
  })
  return { b, rows, columns, printed, draw, aim }
}
test('选敌只显示一份表，字体按实测收缩，7/100 不会显示成 8%，疲惫与可饶恕并存', () => {
  for (const [locale, heading] of [
    ['zh-CN', '饶恕'],
    ['en', 'MERCY'],
    ['ja', 'みのがす'],
  ]) {
    const { b, rows, columns, printed, draw, aim } = fresh(locale)
    Object.assign(b.combat.enemies[1], { hp: 7, tired: true, mercy: 100 })
    b.choose(0)
    b.focus(1)
    draw()
    assert.deepEqual(aim, [1])
    assert.deepEqual(
      rows.map((v) => v.selected),
      [false, true, false],
    )
    assert.deepEqual(
      rows[1].style.badges.map((b) => b.id),
      ['ready', 'tired'],
    )
    assert.equal(columns[2].meter.text, '7%')
    assert.equal(columns[3].meter.text, '100%')
    assert.deepEqual(
      columns.filter((c) => c.heading).map((c) => c.meter.title),
      ['HP', heading],
    )
    assert.equal(printed.filter((t) => t.y > 330 && t.value.includes('通往')).length, 3)
    assert.ok(printed.some((t) => t.value.endsWith('…')))
    for (const { rect, button } of columns) {
      const p = cursorPoint(button)
      assert.equal(b.pick(p.x, p.y), button.index)
      assert.equal(b.pick(rect.x + rect.w - 1, rect.y + rect.h - 1), button.index)
      assert.equal(b.pick(rect.x, 340), undefined)
    }
    assert.equal(b.events.diagnostics.issues.length, 0)
  }
})
test('撤销改名、换列和移动行时，目标编号、命中与伤害逻辑保持一致。坏标记有诊断并回退', () => {
  const { b, rows, columns, draw } = fresh('en')
  const temp = b.scope.fork()
  b.choose(4)
  b.menuEffects.patch((old) => ({ ...old, boxes: [, { x: 17, y: 172, w: 418, h: 40 }] }), temp)
  styles.target.patch(temp, (s, { target }) =>
    target.id !== 'west'
      ? s
      : {
          ...s,
          name: '?',
          meters: [{ ...s.meters[0], id: 'heat', text: '??', title: 'HEAT', fraction: 0.7 }],
        },
  )
  styles.target.patch(temp, (s, { target }) =>
    target.id === 'west' ? { ...s, badges: [{ glyph: [undefined] }] } : s,
  )
  draw()
  assert.equal(rows[1].style.name, '?')
  assert.equal(columns.length, 5)
  assert.equal(columns[2].meter.id, 'heat')
  assert.equal(b.pick(columns[2].rect.x, 187), 1)
  assert.equal(b.events.diagnostics.issues[0].site, 'style.target')
  assert.equal(b.combat.enemies[1].hp, 100)
  temp.dispose()
  draw()
  assert.equal(rows[4].button.y, 373)
  assert.equal(rows[4].style.meters.length, 2)
  assert.equal(b.pick(60, 187), undefined)
})
test('选队友使用同一接口，退出重进没有遗留饶恕栏。原标识在退场过滤后不变化', () => {
  const { b, columns, draw } = fresh('en')
  b.choose(2)
  b.choose(0)
  draw()
  assert.deepEqual(
    columns.map((c) => [c.target.side, c.meter.text]),
    [['party', '10/10']],
  )
  b.back()
  b.back()
  Object.assign(b.combat.enemies[0], { spared: true })
  b.choose(0)
  draw()
  assert.equal(columns[1].target.id, 'west')
  assert.equal(columns[1].target.index, 1)
  assert.equal(columns[1].button.index, 0)
  assert.equal(columns[1].heading, true)
})

test('自定义大编队的两列目标与第二页共享每行属性区和触控区', () => {
  const b = new Encounter({ enemies: [...enemies, ...enemies, ...enemies], waves: [() => ({})] }, [hero])
  b.choose(0)
  for (const index of [0, 3, 5, 6, 8]) {
    b.focus(index)
    const hit = b.buttons.find((s) => s.index === index)
    assert.equal(hit.table, true)
    assert.ok(hit.y + hit.h < 429)
    assert.equal(b.pick(hit.x + hit.w - 1, hit.y + hit.h - 1), index)
    assert.equal(hit.w, index > 5 ? 724 : 368)
  }
})

test('阵型作用域让立绘、选取箭头和气泡共享站位及留白。非法缩放被拒绝', () => {
  const { b, draw } = fresh('en')
  const temp = b.scope.fork()
  const initial = enemyPlacement(b, 0)
  styles.formation.patch(temp, (point, { index }) =>
    index ? point : { ...point, x: 603, y: 72, scale: 0.6, clearance: 98 },
  )
  styles.formation.patch(temp, (point) => ({ ...point, scale: 0 }))
  const art = [],
    aim = []
  layers.enemy.wrap(temp, ({ index, x, y, scale }, next) => {
    art.push([index, x, y, scale])
    next()
  })
  layers.aim.wrap(
    temp,
    ({ index, x, y }, next) => {
      aim.push([index, x, y])
      next()
    },
    10,
  )
  b.choose(0)
  draw()
  assert.deepEqual(art[0], [0, 603, 72, 0.6])
  assert.deepEqual(aim[0], [0, 603, 72])
  assert.equal(b.events.diagnostics.issues[0].site, 'style.formation')
  const at = enemyPlacement(b, 0)
  const c = { font: '16px', save() {}, restore() {}, measureText: () => ({ width: 8 }) }
  const layout = layoutBubble(c, { full: '', glyphs: [], shown: 0, page: 0 }, at, 1, 3)
  assert.equal(layout.tip.x, at.x - at.clearance)
  temp.dispose()
  assert.deepEqual(enemyPlacement(b, 0), initial)
})

test('触摸多页选敌时末行优先于原说明栏，返回和翻页只占表头，移位后控制跟随目标表', () => {
  const b = new Encounter({ enemies: [...enemies, ...enemies, ...enemies], waves: [() => ({})] }, [hero])
  b.choose(0)
  assert.equal(menuHit(b, { x: 520, y: 412 }), 5)
  assert.equal(menuHit(b, { x: 665, y: 411 }), 5)
  assert.equal(menuHit(b, { x: 32, y: 339 }), 'back')
  assert.equal(menuHit(b, { x: 101, y: 339 }), 'previous')
  assert.equal(menuHit(b, { x: 142, y: 339 }), 'next')
  b.turnPage(1)
  assert.equal(menuHit(b, { x: 665, y: 411 }), 8)
  assert.equal(menuHit(b, { x: 142, y: 339 }), 'next')
  b.menuEffects.patch(() => ({ boxes: [, , , , , , { x: 104, y: 172, w: 530 }] }))
  assert.equal(menuHit(b, { x: 112, y: 162 }), 'back')
  assert.equal(menuHit(b, { x: 32, y: 339 }), undefined)
})

test('疲惫加可饶恕使用双色提示。状态过多时保留重要标记和剩余计数，单格画笔可以替换', () => {
  const { b, rows, columns, draw, printed } = fresh('zh-CN')
  b.choose(0)
  Object.assign(b.combat.enemies[0], { tired: true, mercy: 100 })
  for (let i = 0; i < 8; i++)
    b.combat.affect('enemy', 0, { id: 'coat-' + i, name: '冗长状态名称', turns: i + 1 })
  const seen = []
  const child = b.scope.fork()
  layers.badge.wrap(child, (v, next) => {
    seen.push(v)
    if (v.badge.id !== 'ready') next()
  })
  draw()
  assert.equal(rows[0].style.accent, '#62bdff')
  assert.deepEqual(
    seen.slice(0, 2).map((v) => v.badge.id),
    ['ready', 'tired'],
  )
  const last = seen.at(-1)
  assert.equal(last.badge.id, 'overflow')
  assert.equal(last.hidden.length, 10 - (seen.length - 1))
  assert.ok(printed.some((w) => w.value === '+' + last.hidden.length))
  for (const { rect } of seen) assert.ok(rect.x + rect.w < columns[0].rect.x)
  const amount = seen.length
  child.dispose()
  const custom = []
  layers.badge.wrap(b.scope, (v) => custom.push(v))
  styles.target.patch(b.scope, (s) => ({
    ...s,
    accent: false,
    badges: [{ id: 'cost', color: '#fff', width: 32 }],
  }))
  draw()
  assert.equal(seen.length, amount)
  assert.equal(custom[0].style.accent, false)
  assert.deepEqual(
    custom.map((v) => v.rect.w),
    [32, 32, 32],
  )
  assert.deepEqual(b.events.diagnostics.issues, [])
})

test('多个目标的跳字避让右侧血条，可按阵营自绘，重复渲染不改变生命或播放顺序', () => {
  const { b, printed, draw } = fresh('zh-CN')
  const trace = []
  const child = b.scope.fork()
  layers.number.wrap(child, (v, next) => {
    trace.push(v)
    if (v.side === 'party') return
    next()
  })
  layers.impact.wrap(child, (_, next) => {
    trace.push('impact')
    next()
  })
  b.combat.party[0].hp = 5
  draw()
  trace.length = 0
  b.combat.party[0].hp = 9
  b.combat.enemies[0].hp = 77
  b.combat.enemies[1].hp = 1
  draw()
  assert.equal(trace[0], 'impact')
  assert.deepEqual(
    trace.slice(1).map((v) => [v.side, v.index, v.amount]),
    [
      ['party', 0, 4],
      ['enemy', 0, -23],
      ['enemy', 1, -99],
    ],
  )
  for (const v of trace.slice(2)) {
    assert.ok(v.x + v.maxWidth / 2 < 560)
    assert.ok(v.y >= 20)
  }
  assert.ok(!printed.some((p) => p.value === '+4'))
  assert.ok(printed.some((p) => p.value === '-23'))
  child.dispose()
  printed.length = 0
  draw()
  assert.ok(printed.some((p) => p.value === '+4'))
  assert.equal(b.combat.enemies[0].hp, 77)
  assert.equal(trace.length, 4)
})

test('进度仍在，限制时收起星标。解除后无需移动光标即可换回当前目标的标记', () => {
  const { b, rows, columns, draw } = fresh('en')
  const foe = b.combat.enemies[0]
  Object.assign(foe, { mercy: 100, tired: true })
  const status = { id: 'anchor', name: 'Chain', seal: 'spare', turns: 2 }
  b.combat.affect('enemy', 0, status)
  b.choose(0)
  draw()
  assert.equal(columns[1].meter.locked, status.name)
  assert.equal(columns[1].meter.text, '100%')
  assert.deepEqual(
    rows[0].style.badges.map((x) => x.id),
    ['tired', 'anchor'],
  )
  assert.ok(b.combat.dispel('enemy', 0, 'anchor'))
  draw()
  assert.equal(columns[7].meter.locked, undefined)
  assert.deepEqual(
    rows[3].style.badges.map((x) => x.id),
    ['ready', 'tired'],
  )
})
test('阶段刻度、单栏和焦点数字互不影响。隐藏进度时刻度也隐藏', async () => {
  const { applyBattleLook } = await import('../src/player/index.ts')
  const { b, columns, draw } = fresh('ja')
  Object.assign(b.combat.enemies[0], { hp: 79, mercy: 25, gates: [{ hp: 47, mercy: 60 }] })
  b.choose(0)
  draw()
  assert.equal(columns[0].meter.limit, 0.47)
  assert.equal(columns[1].meter.limit, 0.6)
  let stop = applyBattleLook(b.scope, { target: { columns: 'vitals', readout: 'focusNumbers' } })
  draw()
  assert.equal(columns.length, 9)
  assert.deepEqual(
    columns.slice(6).map((x) => x.meter.text),
    ['79%', '', ''],
  )
  stop()
  stop = applyBattleLook(b.scope, { target: { columns: 'mercyOnly', readout: 'conceal' } })
  draw()
  assert.equal(columns.length, 12)
  assert.ok(
    columns
      .slice(9)
      .every((x) => x.meter.id === 'mercy' && x.meter.fraction === 0 && x.meter.limit === undefined),
  )
  stop()
  applyBattleLook(b.scope, { target: { columns: 'names' } })
  draw()
  assert.equal(columns.length, 12)
})
test('1 至 8 个读数任意宽度、两页长名单。保留点击区域和翻页空间，宽度收缩不重叠', async () => {
  const { targetLayout } = await import('../src/player/index.ts')
  const { b } = fresh('zh-CN')
  b.choose(0)
  for (const w of [64, 93, 127, 187, 261, 314, 315, 368, 540, 559, 560, 724, 768]) {
    for (let n = 0; n < 9; n++) {
      const slot = { ...b.buttons[0], x: 0, w, h: 26 }
      const meters = Array.from({ length: n }, (_, i) => ({ id: String(i) }))
      const a = targetLayout(slot, { meters, meterWidth: 168 })
      let right = a.left + a.space
      for (const { rect, heading } of a.columns) {
        assert.ok(
          rect.x >= right && rect.w >= 48 && rect.y >= slot.y && rect.y + rect.h <= slot.y + slot.h,
        )
        assert.equal(heading, true)
        right = rect.x + rect.w
      }
      assert.ok(right <= w)
      if (w >= 315) assert.ok(a.headingRight >= 168)
      assert.deepEqual(
        a.columns.map((c) => c.rect.x),
        targetLayout({ ...slot, index: 7 }, { meters, meterWidth: 168 }).columns.map((c) => c.rect.x),
      )
    }
  }
})

test('双栏的名牌只显示公开名，说明栏太短时错误优先。可按目标接管或隐藏', () => {
  const { b, draw, printed } = fresh('en', [...enemies, ...enemies])
  const frames = []
  layers.targetCaption.wrap(b.scope, (v, next) => {
    frames.push(v)
    next()
  })
  b.choose(0)
  b.focus(4)
  const publicName = '一只身份不明的候鸟'
  styles.target.patch(b.scope, (s, v) => (v.selected ? { ...s, name: publicName } : s))
  draw()
  assert.equal(frames.length, 1)
  assert.equal(frames[0].name, publicName)
  assert.equal(frames[0].button.index, 4)
  assert.ok(printed.some((row) => row.value === publicName && row.y < 260))
  assert.ok(frames[0].rect.x >= 76)
  assert.ok(frames[0].rect.y + frames[0].rect.h <= 254)
  b.combat.affect('enemy', 4, { id: 'ivy', name: '藤蔓', turns: 1, seal: 'spare' })
  draw()
  assert.equal(frames.length, 2)
  assert.match(frames.at(-1).note, /藤蔓/u)
  const hide = styles.target.patch(b.scope, (s) => ({ ...s, caption: 'hidden' }))
  draw()
  assert.equal(frames.length, 2)
  b.message = '银哨还在树梢上，先把它取回来。'
  draw()
  assert.equal(frames.at(-1).warning, true)
  assert.equal(frames.at(-1).note, b.message)
  hide()
  b.message = ''
  b.focus(0)
  draw()
  assert.equal(frames.at(-1).note, '')
  assert.equal(b.events.diagnostics.issues.length, 0)
  b.dispose()
})

test('每名敌人独立隐藏读数，生命始终对准生命。新加的属性可以在行内自报标题', () => {
  const { b, columns, draw } = fresh('en')
  b.choose(0)
  styles.target.patch(b.scope, (s, { target }) =>
    target.index === 0
      ? s
      : {
          ...s,
          meters: target.index === 1 ? [s.meters[0]] : [{ ...s.meters[0], id: 'heat', title: 'HEAT' }],
        },
  )
  draw()
  assert.equal(columns.length, 4)
  assert.equal(columns[2].meter.id, 'hp')
  assert.equal(columns[2].rect.x, columns[0].rect.x)
  assert.ok(!columns[2].inline)
  assert.equal(columns[3].inline, true)
  assert.equal(b.events.diagnostics.issues.length, 0)
  b.dispose()
})

function overlap(a, b) {
  return a.x < b.x + b.w && a.y < b.y + b.h && b.x < a.x + a.w && b.y < a.y + a.h
}
test('名牌可贴近指定中心，找出上下和正中都放不下的夹缝，边界使用整数像素', () => {
  const blocks = [
    { x: 6, y: 0, w: 780, h: 36.1 },
    { x: 0, y: 65.2, w: 768, h: 189 },
  ]
  assert.deepEqual(captionSpace(blocks, 90, 28, { x: 685, y: 8 }), { x: 640, y: 37, w: 90, h: 28 })
  assert.equal(captionSpace(blocks, 88, 29), undefined)
  assert.equal(captionSpace([], 80, 247), undefined)
  assert.equal(captionSpace([], NaN, 42), undefined)
  for (let n = 1; n < 201; n++) {
    const obstacles = Array.from({ length: n % 12 }, (_, i) => ({
      x: (((n + i) * 383) % 720) + 0.3,
      y: (((n + i) * 151) % 260) + 0.4,
      w: 60 + (n % 115),
      h: 70 + (n % 33),
    }))
    const rect = captionSpace(obstacles, 240, 48)
    if (!rect) continue
    assert.ok(
      rect.x >= 76 && rect.x + rect.w <= 762 && rect.y >= 8 && rect.y + rect.h <= 254 && rect.w <= 240,
    )
    assert.ok(!obstacles.some((b) => overlap(rect, b)))
  }
})
test('名牌沿用实际阵型和TP侧标，本帧样式函数只运行一次', () => {
  const { b, draw } = fresh('zh-CN', [{ ...enemies[0], name: '桃花树下' }])
  b.choose(0)
  const hits = [],
    obstacles = [],
    frames = []
  styles.target.patch(b.scope, (s) => ({ ...s, caption: 'always' }))
  styles.gauge.patch(b.scope, (s) => {
    hits.push('tp')
    return { ...s, x: 325, width: 70, y: 10, height: 255, enter: 0, labelSide: 'right' }
  })
  styles.party.patch(b.scope, (s) => {
    hits.push('friend')
    return { ...s, x: 220, y: 222 }
  })
  styles.formation.patch(b.scope, (s) => {
    hits.push('foe')
    return { ...s, x: 610, y: 120 }
  })
  layers.gaugeFill.wrap(b.scope, (v, next) => {
    obstacles.push(v.layout.track, v.layout.label)
    next()
  })
  layers.party.wrap(b.scope, (v, next) => {
    obstacles.push({ x: v.x - 50, y: v.y - 90, w: 100, h: 90 })
    next()
  })
  layers.enemy.wrap(b.scope, (v, next) => {
    obstacles.push({ x: v.x - 152, y: v.y - 90, w: 257, h: 180 })
    next()
  })
  layers.targetCaption.wrap(b.scope, (v, next) => {
    frames.push(v.rect)
    next()
  })
  draw()
  assert.equal(frames.length, 1)
  assert.deepEqual(hits, ['tp', 'friend', 'foe'])
  assert.ok(!obstacles.some((o) => overlap(frames[0], o)))
  assert.equal(b.events.diagnostics.issues.length, 0)
  b.dispose()
})

test('状态文本和阶段钟使用本地化，整项分页，停留计时在转向、回放和翻译变化时重置', () => {
  for (const [locale, range, effect, until, timer] of [
    ['zh-CN', '2 至 4 回合', '暂停出招', '持续', '1 回合'],
    ['en', '2–4 turns', 'Skips attacks', 'Until cleared', '1 turn'],
    ['ja', '2～4ターン', '攻撃休止', '解除まで', '1ターン'],
  ]) {
    const { b, draw } = fresh(locale, [
      { ...enemies[0], name: 'A', gates: [{ hp: 25, mercy: 60, rounds: 2, timeout: 4 }] },
      { ...enemies[1], name: 'B' },
    ])
    const read = []
    layers.targetCaption.wrap(b.scope, (v, next) => {
      read.push(v)
      next()
    })
    styles.target.patch(b.scope, (s) => ({
      ...s,
      captionSeconds: 1,
      phaseInfo: 'clock',
      statusInfo: 'effects',
    }))
    b.combat.affect('enemy', 0, { id: 'fog', name: 'Fog', turns: 1, pause: true, shield: 20, regen: -3 })
    b.combat.affect('enemy', 0, { id: 'veil', name: 'Veil', turns: 1, sustain: true, attack: 2 })
    b.choose(0)
    draw()
    const first = read.at(-1)
    assert.equal(first.page, 0)
    assert.ok(first.pages.some((text) => text.includes(range)))
    assert.ok(first.pages.some((text) => text.includes(effect)))
    assert.ok(first.pages.some((text) => text.includes(timer)))
    assert.ok(first.pages.some((text) => text.includes(until)))
    assert.ok(Object.isFrozen(first.pages))
    b.elapsed = 1.25
    draw()
    assert.equal(read.at(-1).page, 1)
    assert.equal(read.at(-1).progress, 0.25)
    assert.deepEqual(read.at(-1).rect, first.rect)
    b.focus(1)
    draw()
    b.focus(0)
    draw()
    assert.equal(read.at(-1).page, 0)
    b.elapsed = 3
    draw()
    b.elapsed = 2.9
    draw()
    assert.equal(read.at(-1).page, 0)
    b.elapsed = 4.1
    draw()
    assert.equal(read.at(-1).page, 1)
    const pin = styles.target.patch(b.scope, (s) => ({ ...s, captionPage: 100 }))
    draw()
    assert.equal(read.at(-1).page, first.pages.length - 1)
    pin()
    b.combat.enemies[0].stageTurns = 3
    draw()
    assert.equal(read.at(-1).page, 0)
    assert.ok(read.at(-1).pages.join(' ').includes(timer))
    assert.equal(b.events.diagnostics.issues.length, 0)
    b.dispose()
  }
})
test('隐藏的状态和阶段不会出现在说明；插件可以给自己的标记写说明', () => {
  const { b, draw } = fresh('en', [{ ...enemies[0], name: 'C', gates: [{ hp: 50, mercy: 25 }] }])
  b.combat.affect('enemy', 0, { id: 'ink', name: 'Blackout', turns: 2 })
  const frames = []
  layers.targetCaption.wrap(b.scope, (v) => frames.push(v))
  styles.target.patch(b.scope, (s) => ({ ...s, caption: 'always', statusInfo: 'effects' }))
  b.choose(0)
  const hide = styles.target.patch(b.scope, (s) => ({ ...s, badgesMode: 'symbols' }))
  draw()
  assert.deepEqual(frames.at(-1).pages, [])
  hide()
  styles.target.patch(b.scope, (s) => ({
    ...s,
    badges: [{ id: 'a', text: '? ', color: '#fff', detail: 'Try again' }],
  }))
  draw()
  assert.ok(frames.at(-1).note.includes('Try again'))
  assert.ok(!frames.at(-1).note.includes('Blackout'))
  assert.equal(b.events.diagnostics.issues.length, 0)
  b.dispose()
})

test('聚焦试算只更新当前行，逐行比较分别假设当前队员攻击不同敌人，隐藏情报时不暴露数值', async () => {
  const { applyBattleLook } = await import('../src/player/index.ts')
  for (const locale of ['zh-CN', 'en', 'ja']) {
    const { b, columns, rows, draw } = fresh(locale)
    b.choose(0)
    b.focus(1)
    const sample = () => {
      rows.length = 0
      columns.length = 0
      draw()
      return columns.filter((v) => v.meter.id === 'hp').map((v) => v.meter)
    }
    assert.ok(sample().every((m) => m.next === undefined))
    let stop = applyBattleLook(b.scope, { target: { forecast: 'focused' } })
    const focused = sample()
    assert.deepEqual(
      focused.map((m) => m.next),
      [undefined, 0.95, undefined],
    )
    assert.match(focused[1].previewNote, /100% → 95%/)
    assert.ok(!focused[1].previewNote.includes('hint.'))
    stop()
    stop = applyBattleLook(b.scope, { target: { forecast: 'candidates', readout: 'hp' } })
    const all = sample()
    assert.deepEqual(
      all.map((m) => m.next),
      [0.95, 0.95, 0.95],
    )
    assert.match(all[1].previewNote, /100\/100 → 95\/100/)
    assert.equal(all[0].previewNote, undefined)
    assert.equal(b.combat.plans.length, 0)
    stop()
    stop = applyBattleLook(b.scope, { target: { forecast: 'candidates', readout: 'bars' } })
    assert.ok(sample().every((m) => m.next === 0.95 && m.previewNote === undefined))
    stop()
    const mask = styles.target.patch(b.scope, (s) => ({
      ...s,
      forecast: 'candidates',
      meters: s.meters.map((m) => ({ ...m, text: '???' })),
    }))
    assert.ok(sample().every((m) => m.next === undefined && !m.previewNote))
    mask()
    styles.target.patch(
      b.scope,
      (s) => ({ ...s, meters: s.meters.map((m) => ({ ...m, next: 0.51, previewNote: 'Secret' })) }),
      -10,
    )
    applyBattleLook(b.scope, { target: { forecast: 'candidates', readout: 'conceal' } })
    assert.ok(sample().every((m) => m.next === undefined && m.text === '?' && !m.previewNote))
    assert.ok(columns.every(({ meter: m }) => m.next === undefined && !m.previewNote))
    assert.deepEqual(b.events.diagnostics.issues, [])
    b.dispose()
  }
})
test('反击脚本保持静默，作者能显式提供任意目标栏的试算值和自定义名牌', () => {
  let called = 0
  const { b, columns, draw } = fresh('en', [
    {
      ...enemies[0],
      react() {
        called++
        return { dodge: true }
      },
    },
  ])
  b.choose(0)
  styles.target.patch(b.scope, (s) => ({ ...s, forecast: 'focused' }))
  draw()
  assert.equal(called, 0)
  assert.ok(columns.every((c) => c.meter.next === undefined))
  columns.length = 0
  styles.target.patch(b.scope, (s) => ({
    ...s,
    meters: [
      ...s.meters,
      {
        id: 'wind',
        title: 'Wind',
        fraction: 0.12,
        next: 0.4,
        text: '12',
        fill: '#fd4',
        empty: '#111',
        previewNote: 'Gust',
      },
    ],
  }))
  draw()
  assert.equal(columns.at(-1).meter.next, 0.4)
  assert.equal(columns.at(-1).meter.previewNote, 'Gust')
  assert.equal(called, 0)
  assert.deepEqual(b.events.diagnostics.issues, [])
  b.dispose()
})
