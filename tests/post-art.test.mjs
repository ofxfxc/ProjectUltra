import test from 'node:test'
import assert from 'node:assert/strict'
import { sample } from '../src/maker/art/sample.ts'
import { iris } from '../src/maker/art/iris/index.ts'
import { box } from '../src/maker/art/post/letter.ts'
import { bicycle } from '../src/maker/art/post/cycle.ts'
import { office } from '../src/maker/art/post/office.ts'
import { readSpriteAsset, spritePixels } from '../src/author/index.ts'

test('夜邮局、红邮筒、自行车的每帧独立，往返交换后每个像素相同', () => {
  assert.equal(sample(), iris())
  for (const [item, count] of [
    [office, 4],
    [box, 8],
    [bicycle, 6],
  ]) {
    const sheet = item(),
      copy = readSpriteAsset(JSON.parse(JSON.stringify(sheet)))
    assert.deepEqual(spritePixels(copy), spritePixels(sheet))
    const ids = Object.values(copy.clips).flatMap((c) => c.frames.map((f) => f.value.x))
    assert.equal(new Set(ids).size, count)
    assert.equal(copy.width, count * copy.clips.idle.frames[0].value.w)
  }
})
