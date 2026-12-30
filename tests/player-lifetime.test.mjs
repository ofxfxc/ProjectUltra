import test from 'node:test'
import assert from 'node:assert/strict'
import { Player } from '../src/player/index.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { fresh } from '../src/maker/defaults.ts'

test('静态重绘不走时，帧号为零时不会重复启动，绘制钩子可同步卸载', () => {
  const scheduled = new Map()
  let calls = 0,
    draws = 0
  const fake = {
    window: new EventTarget(),
    document: new EventTarget(),
    requestAnimationFrame(fn) {
      scheduled.set(calls, fn)
      return calls++
    },
    cancelAnimationFrame(id) {
      scheduled.delete(id)
    },
  }
  const old = new Map(Object.keys(fake).map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]))
  const canvas = Object.assign(new EventTarget(), { getContext: () => ({ save() {}, restore() {} }) })
  Object.assign(globalThis, fake)
  try {
    const p = new Player(canvas, makeGame(fresh()), {
      drawMap() {
        draws++
      },
    })
    p.draw()
    p.draw()
    assert.equal(p.frames, 0)
    assert.equal(draws, 2)
    p.start((player) => player.dispose())
    p.start()
    assert.equal(calls, 1)
    const fn = scheduled.get(0)
    scheduled.delete(0)
    fn(50)
    assert.equal(draws, 3)
    assert.equal(scheduled.size, 0)
    p.dispose()
    p.start()
    assert.equal(scheduled.size, 0)
  } finally {
    for (const [key, d] of old)
      if (d) Object.defineProperty(globalThis, key, d)
      else delete globalThis[key]
  }
})

test('宿主帧故障可定位、暂停、修复再试。出错时仍可查看工作台和清除输入', () => {
  let scheduled,
    now = 35,
    maps = 0,
    inspected = 0,
    badObserver = false
  const words = []
  const target = {
    save() {},
    restore() {},
    fillRect() {},
    fillText(s) {
      words.push(s)
    },
    measureText(s) {
      return { width: s.length * 8 }
    },
  }
  const canvas = Object.assign(new EventTarget(), {
    getContext() {
      return target
    },
  })
  const fake = {
    window: new EventTarget(),
    document: new EventTarget(),
    requestAnimationFrame(fn) {
      scheduled = fn
      return 1
    },
    cancelAnimationFrame() {
      scheduled = undefined
    },
  }
  const old = new Map(Object.keys(fake).map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]))
  Object.assign(globalThis, fake)
  let player
  const frame = () => {
    assert.ok(scheduled)
    const draw = scheduled
    scheduled = undefined
    draw((now += 17))
  }
  try {
    let faultyMap = true
    const p = (player = new Player(canvas, makeGame(fresh()), {
      drawMap() {
        maps++
        if (faultyMap) throw new Error('missing tile')
      },
      score() {
        throw new Error('bad track')
      },
    }))
    p.start(() => {
      inspected++
      if (badObserver) throw new Error('observer')
    })
    frame()
    assert.equal(p.failure.site, 'draw')
    assert.equal(p.paused, true)
    frame()
    frame()
    assert.equal(maps, 1)
    assert.equal(p.frames, 0)
    assert.equal(inspected, 3)
    assert.ok(words.includes('missing tile'))
    faultyMap = false
    p.input.pressed.add('pause')
    frame()
    assert.equal(maps, 2)
    assert.equal(p.failure, undefined)
    assert.equal(p.paused, false)
    assert.equal(p.game.diagnostics.issues.at(-1).site, 'score')
    const step = p.story.step
    p.story.step = () => {
      throw Error('bad step')
    }
    p.input.pressed.add('ok')
    frame()
    assert.equal(p.failure.site, 'step')
    assert.equal(p.input.pressed.size, 0)
    p.story.step = step
    p.stepFrame()
    assert.equal(p.failure, undefined)
    assert.equal(p.paused, true)
    badObserver = true
    frame()
    assert.equal(p.failure.site, 'afterDraw')
    const stopped = inspected
    frame()
    assert.equal(inspected, stopped)
    badObserver = false
    p.pause(false)
    frame()
    assert.equal(p.failure, undefined)
    assert.equal(inspected, stopped + 1)
    assert.deepEqual(
      p.game.diagnostics.issues.filter((e) => e.code === 'frame').map((e) => e.site),
      ['draw', 'step', 'afterDraw'],
    )
  } finally {
    player?.dispose()
    for (const [key, d] of old)
      if (d) Object.defineProperty(globalThis, key, d)
      else delete globalThis[key]
  }
})

test('事件请求断点时仍处理本帧余下动作，低帧率下的同一批追帧不会越过断点', () => {
  let next
  const fake = {
    window: new EventTarget(),
    document: new EventTarget(),
    requestAnimationFrame(fn) {
      next = fn
      return 1
    },
    cancelAnimationFrame() {
      next = undefined
    },
  }
  const old = new Map(Object.keys(fake).map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]))
  Object.assign(globalThis, fake)
  let p
  try {
    const canvas = Object.assign(new EventTarget(), { getContext: () => ({ save() {}, restore() {} }) })
    p = new Player(canvas, makeGame(fresh()), { drawMap() {} })
    p.pauseOverlay = false
    const seen = []
    p.game.events.on('world:step', () => p.pauseAfterFrame(), { once: true, priority: 60 })
    p.game.events.on('world:step', () => seen.push([p.frames, p.paused]), { priority: -30 })
    p.start()
    next(10)
    next(110)
    assert.equal(p.frames, 1)
    assert.equal(p.paused, true)
    assert.deepEqual(seen, [[1, false]])
    next(210)
    assert.equal(p.frames, 1)
    p.stepFrame()
    assert.equal(p.frames, 2)
    assert.equal(p.paused, true)
    p.pause(false)
    p.pauseAfterFrame()
    p.pause(false)
    next(310)
    assert.ok(p.frames >= 7)
    assert.equal(p.paused, false)
    assert.deepEqual(p.game.diagnostics.issues, [])
  } finally {
    p?.dispose()
    for (const [key, d] of old)
      if (d) Object.defineProperty(globalThis, key, d)
      else delete globalThis[key]
  }
})
