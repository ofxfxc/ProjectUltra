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
    sparse: false,
    getImageData(x, y, w, h) {
      reads++
      const pixels = Uint32Array.from({ length: w * h }, (_, i) => 100 * reads + i)
      if (this.sparse) {
        pixels.fill(0)
        pixels[1] = 1
      }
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
  ink.sparse = true
  const frames = []
  for (let i = 0; i < 2; i++) {
    sheet.add(
      { x: 10, y: 3, w: 4, h: 2 },
      () => paints++,
      (a, r) => frames.push([a.width, a.height, r]),
      'needle',
    )
    sheet.flush()
  }
  assert.deepEqual(frames, [
    [4, 2, { x: 0, y: 0, w: 4, h: 2 }],
    [1, 1, { x: 0, y: 0, w: 1, h: 1, trim: { x: 1, y: 0, w: 4, h: 2 } }],
  ])
  assert.deepEqual([reads, paints], [7, 10])
})

test('画幅收紧到非零像素，忽略相邻格。单级透明度、间隙、偏移和空帧均可还原', () => {
  const page = { width: 9, height: 6, pixels: new Uint32Array(54) }
  const box = { x: 2, y: 1, w: 6, h: 4 }
  const a = page.pixels
  a[9 + 1] = a[9 + 8] = a[4] = a[45 + 5] = 0xffffffff
  a[18 + 4] = 0x01000000
  a[27 + 6] = 0x8f412fc1
  const book = new StampBook(7)
  book.put('dim', page, box)
  const dim = book.get('dim')
  assert.deepEqual(dim, {
    width: 3,
    height: 2,
    pixels: Uint32Array.of(0x01000000, 0, 0, 0, 0, 0x8f412fc1),
    trim: { x: 2, y: 1, w: 6, h: 4 },
  })
  assert.notEqual(dim.pixels.buffer, page.pixels.buffer)
  a[18 + 4] = a[27 + 6] = 0
  book.put('gone', page, box)
  assert.deepEqual(book.get('gone'), {
    width: 1,
    height: 1,
    pixels: Uint32Array.of(0),
    trim: { x: 0, y: 0, w: 6, h: 4 },
  })
  assert.equal(book.get('dim'), dim)
  book.put('third', page, box)
  assert.equal(book.get('gone'), undefined)
  assert.equal(book.get('dim'), dim)
  assert.equal(dim.pixels[0], 0x01000000)
  const none = new StampBook(0)
  none.put('skip', page, box)
  assert.equal(none.get('skip'), undefined)
})

test('缓存收紧后所有小画幅组合逐像素可逆，不把临时图集留在内存中', () => {
  const book = new StampBook(192)
  for (let mask = 0; mask < 512; mask++) {
    const pixels = Uint32Array.from({ length: 25 }, () => 0xff00ffff)
    const page = { width: 5, height: 5, pixels }
    for (let i = 0; i < 9; i++) pixels[6 + (i % 3) + 5 * Math.floor(i / 3)] = mask & (1 << i) ? i + 1 : 0
    book.put('slot', page, { x: 1, y: 1, w: 3, h: 3 })
    const frame = book.get('slot')
    assert.notEqual(frame.pixels.buffer, pixels.buffer)
    const { x, y, w, h } = frame.trim ?? { x: 0, y: 0, w: 3, h: 3 }
    assert.deepEqual([w, h], [3, 3])
    const result = new Uint32Array(9)
    for (let j = 0; j < frame.height; j++)
      for (let i = 0; i < frame.width; i++)
        result[(y + j) * 3 + x + i] = frame.pixels[j * frame.width + i]
    assert.deepEqual(result, sliceInk(page, { x: 1, y: 1, w: 3, h: 3 }).pixels)
  }
})
