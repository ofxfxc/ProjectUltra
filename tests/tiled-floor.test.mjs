/** @file 在一幕剧场与专业地图编辑器之间传递地面；全程不执行文件中的脚本或下载图片。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { gzipSync, deflateSync } from 'node:zlib'
import { gardenId, gardenTiles } from '../src/kit/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { moonCourt } from '../src/maker/editor/court.ts'
import { patchKeys, size, blankGround } from '../src/maker/project/ground.ts'
import { fromTiled, toTiled, FloorFormatError } from '../src/maker/editor/tiled-floor.ts'

test('往返 16 种材质与两种通行状态、全部隐藏条件层、踏入和离开踏板时不丢失数据', async () => {
  const g = blankGround()
  g.base = Array.from({ length: size }, (_, i) => gardenId(gardenTiles[i % 16], i % 32 > 15))
  for (const [i, key] of patchKeys.entries()) {
    const plane = (g.layers[key] = Array(size).fill(0))
    plane[i * 29] = gardenId('wall', i % 2 === 0)
  }
  g.plates = [
    { cell: 0, channel: 'P', edge: 'leave', write: 'toggle' },
    { cell: size - 1, channel: 'B', edge: 'enter', write: 'off' },
  ]
  const file = toTiled(g)
  assert.equal(file.layers.length, 21)
  assert.equal(file.tilesets[0].tilecount, 32)
  assert.deepEqual(
    file.layers[0].data.slice(0, 32),
    Array.from({ length: 32 }, (_, i) => i + 1),
  )
  file.layers.reverse()
  file.tilesets[0].image = 'file:///unresolved/garden.png'
  assert.deepEqual(await fromTiled(file), g)
  assert.deepEqual(await fromTiled(toTiled(blankGround())), blankGround())
  const old = toTiled(blankGround())
  old.layers = old.layers.filter((l) => !/^[I-P]$/.test(l.name))
  assert.equal(old.layers.length, 13)
  assert.deepEqual(await fromTiled(old), blankGround())
})

test('支持 Tiled 重新压缩地面数据。缺失的条件层代表空层，覆盖格 0 保持继承', async () => {
  const g = moonCourt(fresh().map, 'F')
  for (const codec of ['base64', 'gzip', 'zlib']) {
    const map = toTiled(g)
    map.layers = map.layers.filter((l) => ['base', 'F', 'plates'].includes(l.name))
    for (const l of map.layers.slice(0, 2)) {
      const b = Buffer.alloc(size * 4)
      l.data.forEach((value, i) => b.writeUInt32LE(value, i * 4))
      l.encoding = 'base64'
      l.data = (codec === 'gzip' ? gzipSync(b) : codec === 'zlib' ? deflateSync(b) : b).toString(
        'base64',
      )
      if (codec !== 'base64') l.compression = codec
    }
    assert.deepEqual(await fromTiled(map), g)
  }
})

test('拒绝错版、非法图集、越界格号、重复踏板、意外改名与新增图层，错误可本地化', async () => {
  const original = toTiled(moonCourt(fresh().map, 'G'))
  for (const [key, change] of [
    ['format', (m) => (m.tilesets[0].firstgid = 3)],
    ['format', (m) => delete m.properties],
    ['format', (m) => (m.width = 34)],
    ['layers', (m) => (m.layers[2].offsetx = 2)],
    ['layers', (m) => (m.layers[1].name = 'base')],
    ['layers', (m) => (m.layers[1].name = '__proto__')],
    ['layers', (m) => m.layers.pop()],
    ['layers', (m) => (m.layers[3].type = 'group')],
    ['encoding', (m) => m.layers[1].data.pop()],
    ['tile', (m) => (m.layers[1].data[13] = 0x80000004)],
    ['tile', (m) => (m.layers[0].data[13] = 0)],
    ['tile', (m) => (m.layers[0].data[13] = 33)],
    ['plates', (m) => (m.layers.at(-1).objects[0].x = -1)],
    ['plates', (m) => (m.layers.at(-1).objects[0].name = 'Z')],
    ['plates', (m) => (m.layers.at(-1).objects[0].point = false)],
    ['plates', (m) => m.layers.at(-1).objects.push(m.layers.at(-1).objects[0])],
  ]) {
    const m = structuredClone(original)
    change(m)
    await assert.rejects(fromTiled(m), (e) => e instanceof FloorFormatError && e.key === key, key)
  }
})
