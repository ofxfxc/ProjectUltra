import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'
import { scene } from '../src/example/scenes.ts'

test('所有可达场景的过场钩子都能创建、快进或跳过。只有剧本提交才修改进度', () => {
  const game = new Game(project)
  const snapshot = game.save()
  const found = new Set()
  const visit = (event) => {
    if (event.scene) found.add(event.scene)
    event.lines?.forEach(visit)
    event.choices?.forEach(visit)
  }
  project.rooms.forEach((r) => r.npcs?.forEach(visit))
  assert.ok(found.size >= 12)
  for (const id of found) {
    const a = scene(id, game)
    assert.ok(a.duration > 0, id)
    a.update(a.duration / 2)
    a.skip()
    assert.equal(a.done, true)
    assert.notEqual(a, scene(id, game))
  }
  assert.deepEqual(game.save(), snapshot)
})
