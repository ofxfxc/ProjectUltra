/** @file Tiled TMJ 小端 GID、解压大小限制、外部编解码接口和原生浏览器实测。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { gzipSync, deflateSync, zstdCompressSync, zstdDecompressSync } from 'node:zlib'
import { build } from 'esbuild'
import { openChrome } from '../tools/chrome.mjs'
import { loadTiled, importTiled, tileAt, World } from '../src/engine/index.ts'

const gids = [0x80000001, 0, 0xf0000002, 0x01020304]
const options = { id: 'port', editable: { front: { solid: [1] } } }
function raw() {
  const b = Buffer.alloc(gids.length * 4)
  gids.forEach((gid, i) => b.writeUInt32LE(gid, i * 4))
  return b
}
const group = { type: 'objectgroup', objects: [{ class: 'spawn', point: true, x: 27, y: 29 }] }
function layer(compression = '', data = raw()) {
  return {
    type: 'tilelayer',
    name: 'front',
    encoding: 'base64',
    compression,
    width: 2,
    height: 2,
    data: ' \n' + Buffer.from(data).toString('base64') + '\t\n',
  }
}
function map(grid) {
  return {
    orientation: 'orthogonal',
    tilewidth: 16,
    tileheight: 16,
    width: 2,
    height: 2,
    layers: [group, { type: 'group', layers: [grid] }],
  }
}
function chunks(codec, bytes) {
  const grid = layer(codec, bytes)
  const data = grid.data
  delete grid.data
  grid.chunks = [
    { x: -8, y: -3, width: 2, height: 2, data },
    { x: 6000, y: 8000, width: 2, height: 2, data },
  ]
  return { ...map(grid), infinite: true, width: 0, height: 0 }
}

test('Base64 以无符号小端 32 位还原，翻转位参与显示，不干扰阻挡', async () => {
  const json = map(layer())
  const decoded = importTiled(json, options)
  assert.deepEqual(decoded.layers[0].data, gids)
  assert.equal(tileAt(decoded.layers[0], 1, 1), 0x01020304)
  assert.deepEqual(new World([decoded.room]).room.solids, [{ x: 0, y: 0, w: 16, h: 16 }])
  assert.deepEqual(await loadTiled(json, options), decoded)
  const blocked = structuredClone(json)
  blocked.layers[1].layers[0].data = '!!'
  assert.throws(() => importTiled(blocked, options), /Base64/)
  assert.throws(() => importTiled(map(layer('', Buffer.alloc(8))), options), /长度/)
  assert.throws(() => importTiled(map(layer('', Buffer.alloc(40))), options), /长度/)
  assert.throws(() => importTiled(json, { ...options, maxCells: 3 }), /maxCells/)
})

for (const [codec, encode] of [
  ['gzip', gzipSync],
  ['zlib', deflateSync],
]) {
  test(codec + ' 可在地图和无限层逐块还原。尺寸上限只受真实源格影响', async () => {
    const data = encode(raw())
    const source = map(layer(codec, data))
    const copy = structuredClone(source)
    assert.throws(() => importTiled(source, options), /loadTiled/)
    assert.deepEqual((await loadTiled(source, options)).layers[0].data, gids)
    assert.deepEqual(copy, source)
    const islands = chunks(codec, data)
    const result = await loadTiled(islands, { ...options, maxCells: 8 })
    const w = new World([result.room])
    assert.equal(w.tiles.get('front', -8, -3), 0x80000001)
    assert.equal(w.tiles.get('front', 6001, 8001), 0x01020304)
    assert.equal(w.tiles.get('front', 9, 77), 0)
    assert.equal(w.room.solids.length, 2)
    let called = false
    await assert.rejects(
      loadTiled(islands, {
        ...options,
        maxCells: 7,
        decompress() {
          called = true
          return raw()
        },
      }),
      /maxCells/,
    )
    assert.equal(called, false)
    const bad = chunks(codec, encode(Buffer.alloc(6)))
    await assert.rejects(loadTiled(bad, options), /front \(-8,-3\).*解压长度不足/)
    await assert.rejects(
      loadTiled(map(layer(codec, encode(Buffer.alloc(1048576)))), options),
      /解压长度超过/,
    )
    await assert.rejects(
      loadTiled(map(layer(codec, Buffer.from([1, 2, 3]))), options),
      /front .*解压失败/,
    )
  })
}

test('作者可在离线构建中接入 zstd。不同解码器可异步返回，隐藏图层和外部路径不会触发访问', async () => {
  const src = chunks('zstd', zstdCompressSync(raw()))
  src.layers.push({ type: 'group', visible: false, layers: [layer('zstd', Buffer.alloc(12))] })
  await assert.rejects(loadTiled(src, options), /请提供 decompress/)
  let decoded = 0
  const map = await loadTiled(src, {
    ...options,
    async decompress(codec, input, expected) {
      assert.equal(codec, 'zstd')
      assert.equal(expected, 16)
      decoded++
      const out = new Uint8Array(expected + 4)
      out.set(zstdDecompressSync(input, { maxOutputLength: expected }), 3)
      return out.subarray(3, 3 + expected)
    },
  })
  assert.equal(decoded, 2)
  assert.equal(tileAt(map.layers[0], -8, -2), 0xf0000002)
  await assert.rejects(loadTiled(src, { ...options, decompress: () => new Uint8Array(3) }), /返回类型/)
  await assert.rejects(
    loadTiled(src, {
      ...options,
      decompress: () => {
        throw Error('codec is offline')
      },
    }),
    /codec is offline/,
  )
})

test('Chromium 断网加载 gzip 分块和 zlib 平面，两种格式的 GID 与 Node 一致', async () => {
  const { outputFiles } = await build({
    bundle: true,
    platform: 'browser',
    format: 'iife',
    globalName: 'ReadTMJ',
    write: false,
    stdin: {
      contents: "export {loadTiled,tileAt} from './src/engine/tiled.ts'",
      resolveDir: process.cwd(),
    },
  })
  const browser = await openChrome()
  try {
    const p = await browser.newPage()
    await p.context().setOffline(true)
    await p.addScriptTag({ content: outputFiles[0].text })
    const result = await p.evaluate(
      async ([a, b]) => {
        const { loadTiled, tileAt } = globalThis.ReadTMJ
        const one = await loadTiled(a, { id: 'one' }),
          two = await loadTiled(b, { id: 'two' })
        return [tileAt(one.layers[0], -8, -2), two.layers[0].data]
      },
      [chunks('gzip', gzipSync(raw())), map(layer('zlib', deflateSync(raw())))],
    )
    assert.deepEqual(result, [0xf0000002, gids])
  } finally {
    await browser.close()
  }
})
