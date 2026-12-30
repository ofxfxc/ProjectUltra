import test from 'node:test'
import assert from 'node:assert/strict'
import { floorVersion, StampBook, sliceInk } from '../src/kit/field/stamp.ts'
import { InkSheet } from '../src/kit/field/sheet.ts'

const atlas = { width: 5, height: 3, pixels: Uint32Array.from({ length: 15 }, (_, i) => i) }
test('跨帧画幅只保留自己的一格，达到上限时按最近使用回收，替换不重复计数', () => {
  const book = new StampBook(8)
  const slot = { x: 1, y: 1, w: 2, h: 2 }
  const cut = sliceInk(atlas, slot)
  assert.deepEqual([...cut.pixels], [6, 7, 11, 12])
  assert.notEqual(cut.pixels.buffer, atlas.pixels.buffer)
  book.put('a', atlas, slot)
  book.put('b', atlas, slot)
  assert.deepEqual(book.get('a'), cut)
  book.put('c', atlas, slot)
  assert.equal(book.get('b'), undefined)
  book.put('a', atlas, { ...slot, x: 2 })
  assert.deepEqual([...book.get('a').pixels], [7, 8, 12, 13])
  assert.deepEqual(book.get('c'), cut)
  book.put('a', atlas, { x: 0, y: 0, w: 5, h: 3 })
  assert.equal(book.get('a'), undefined)
  assert.deepEqual(book.get('c'), cut)
  assert.throws(() => new StampBook(-1))
})

test('底图键区分类型、画面版本、位置、顺序和半透明，任何一个动态物件都阻止复用', () => {
  const a = { x: 1, foot: 0, y: 1, plane: 0, alpha: 1, key: 'a' }
  const b = { ...a, key: 'b' }
  const version = ({ key }) => key
  const seen = floorVersion(3, [a, b], version)
  assert.equal(floorVersion(3, [a, b]), undefined)
  assert.equal(
    floorVersion(3, [a, b], (i) => (i === a ? i.key : undefined)),
    undefined,
  )
  assert.equal(
    floorVersion(3, [a, b], () => NaN),
    undefined,
  )
  assert.equal(floorVersion(undefined, [a, b], version), undefined)
  for (const change of [{ alpha: 0.42 }, { x: 4 }, { foot: 3 }, { y: 6 }, { key: 'c' }, { plane: 7 }]) {
    assert.notEqual(floorVersion(3, [{ ...a, ...change }, b], version), seen)
  }
  assert.notEqual(floorVersion('3', [a, b], version), seen)
  assert.notEqual(floorVersion(3, [b, a], version), seen)
  assert.notEqual(floorVersion(seen, [], version), seen)
  assert.equal(floorVersion(3, [{ ...a }, { ...b }], version), seen)
})

test('图集命中不改变绘画顺序，不产生额外回读。画幅或帧号变化后重新采样', (t) => {
  let reads = 0,
    paints = 0
  const ink = {
    canvas: {},
    save() {},
    restore() {},
    beginPath() {},
    rect() {},
    clip() {},
    translate() {},
    clearRect() {},
    getImageData(x, y, w, h) {
      reads++
      const pixels = Uint32Array.from({ length: w * h }, (_, i) => 100 * reads + i)
      return { data: new Uint8ClampedArray(pixels.buffer) }
    },
  }
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      createElement: () => ({
        getContext() {
          ink.canvas = this
          return ink
        },
      }),
    },
  })
  t.after(() => delete globalThis.document)
  const sheet = new InkSheet(40, 20)
  const records = []
  function add(v, x = 0) {
    sheet.add(
      { x, y: 0, w: 4, h: 1 },
      () => paints++,
      (a, rect) => records.push(a.pixels[rect.y * a.width + rect.x]),
      v,
    )
  }
  add()
  add('sun')
  sheet.flush()
  assert.deepEqual(records, [100, 104])
  add('sun')
  sheet.flush()
  assert.deepEqual([reads, paints], [1, 2])
  add()
  add('sun')
  add('sun', 1)
  add('moon')
  sheet.flush()
  assert.deepEqual(records, [100, 104, 104, 200, 104, 204, 208])
  assert.deepEqual([reads, paints], [2, 5])
  add('sun', 1)
  add('moon')
  sheet.flush()
  assert.deepEqual(records.slice(-2), [204, 208])
  assert.deepEqual([reads, paints], [2, 5])
  add({ local: 'sun', x: 1, y: 0 })
  sheet.flush()
  add({ local: 'sun', x: 45, y: 0 }, 44)
  sheet.flush()
  assert.deepEqual(records.slice(-2), [300, 300])
  add({ local: 'sun', x: 46, y: 0 }, 44)
  sheet.flush()
  assert.deepEqual(records.slice(-2), [300, 400])
  add({ local: 'sun', x: Infinity, y: 0 }, 44)
  sheet.flush()
  add({ local: 'sun', x: Infinity, y: 0 }, 44)
  sheet.flush()
  assert.deepEqual([reads, paints], [6, 9])
})
