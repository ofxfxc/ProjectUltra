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
