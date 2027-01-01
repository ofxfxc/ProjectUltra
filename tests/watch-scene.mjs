/** @file 按正式剧情时钟观看或跳过分镜，把时序标记交给场景测试。 */
import { StoryUI } from '../src/player/story.ts'
import { off } from './one-act.mjs'
import assert from 'node:assert/strict'
export function watchScene(g, skip = false) {
  const notes = []
  const ui = new StoryUI(
    {
      save() {},
      restore() {},
      measureText(value) {
        return { width: value.length * 9 }
      },
    },
    {},
  )
  const next = (key) => ui.step(g, 1 / 60, off, key ? new Set([key]) : off)
  const stop = g.scope.on('scene:cue', ({ data }) => notes.push(data.cue))
  next()
  assert.ok(ui.playing)
  if (skip) next('back')
  for (let i = 0; i < 900 && ui.playing; i++) next()
  stop()
  assert.equal(ui.playing, false)
  assert.ok(g.world.dialogue)
  return { notes, next }
}
