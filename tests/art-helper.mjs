import { readArtBook, createSpriteAsset } from '../src/author/index.ts'
import { spriteGrid } from '../src/engine/index.ts'

export function library() {
  const raster = {
    width: 4,
    height: 1,
    data: new Uint8Array([0, 0, 0, 0, 255, 0, 0, 255, 0, 0, 255, 255, 0, 255, 33, 127]),
  }
  const clip = (i) => spriteGrid({ w: 1, h: 1, columns: 4 }, [i])
  const asset = createSpriteAsset(
    raster,
    { idle: clip(1), 挨打: clip(2), 高兴: clip(3) },
    '一 < 二 & 🐝',
  )
  return readArtBook({
    format: 'ultra.art/1',
    sources: [{ id: 'art-1', name: '熊蜂', asset }],
    bindings: {
      'enemy/0': { source: 'art-1', rate: 135, aliases: { hurt: '挨打' } },
      'walker/lan': { source: 'art-1', dx: -10, dy: 8, flip: true },
    },
  })
}
