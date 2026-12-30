import test from 'node:test'
import assert from 'node:assert/strict'
import { Workspace } from '../src/maker/editor/art/workspace.ts'
import { track } from '../src/maker/editor/art/monitor.ts'
import { roles, motionTitle, requests } from '../src/maker/editor/art/motion.ts'
import { languages } from '../src/maker/project/draft.ts'
import { fresh } from '../src/maker/defaults.ts'
import { iris } from '../src/maker/art/iris/index.ts'
import { library } from './art-helper.mjs'

test('分配、改帧、继承与撤销使用同一份独立工作稿。删除标签清理所有对象中的引用', () => {
  const d = fresh()
  const w = new Workspace(d, 'party/lan')
  w.load({ asset: library().sources[0].asset, grid: false, name: '星' })
  w.action = 'hit'
  w.link('高兴')
  w.select('card/lan')
  assert.ok(w.current.inherited)
  const id = w.current.row.id
  w.bind(id)
  w.action = 'hit'
  w.link('高兴')
  assert.equal(track(w.model).name, '高兴')
  w.removeTag('高兴')
  assert.equal(w.current.binding.aliases, undefined)
  assert.equal(w.book.bindings['party/lan'].aliases, undefined)
  w.undo()
  assert.equal(w.book.bindings['party/lan'].aliases.hit, '高兴')
  w.write('hit', { columns: 4, rows: 1, order: '1-3', fps: 4, ping: true, loop: false })
  assert.deepEqual(track(w.model), { name: 'hit', duration: 1, ends: [0.25, 0.5, 0.75, 1] })
  w.remove()
  assert.equal(w.book, undefined)
  w.undo()
  assert.equal(w.current.row.id, id)
  assert.equal(d.art, undefined)
})
test('每个标准动作有三语名称。左右镜像和缺失的过渡姿势能被预览', () => {
  for (const names of Object.values(roles))
    for (const action of names) {
      const values = languages.map((locale) => motionTitle(action, locale))
      assert.ok(values.every(Boolean) && values[0] !== action && values[2] !== action)
      assert.equal(requests(action)[0].name, action)
    }
  const w = new Workspace(fresh(), 'walker/lan')
  w.load({ asset: iris(), name: 'Iris' })
  w.action = 'walk.right'
  assert.equal(track(w.model).name, 'walk.left')
  assert.equal(requests('walk.right')[1].mirror, true)
  assert.deepEqual(
    requests('turnOff').map((i) => i.name),
    ['turnOff', 'off', 'idle'],
  )
})
test('导入其他作品的绑定时保留额外目标和未分配图像。解绑后可撤销', () => {
  const w = new Workspace(fresh(), 'enemy/enemy-0')
  w.load({ book: library() })
  w.select('enemy/0')
  assert.equal(w.target.group, 'other')
  w.bind('')
  assert.ok(!w.options.some((item) => item.keys[0] === 'enemy/0'))
  w.undo()
  assert.ok(w.options.some((item) => item.keys[0] === 'enemy/0'))
  assert.equal(w.book.sources.length, 1)
})

test('编辑署名、改标签、返回旧版本仍只解码同一张图一次，独立导入不共用画布', async (t) => {
  const { spriteSurface } = await import('../src/player/sprite-art.ts')
  const { reviseSprite, readSpriteAsset } = await import('../src/author/art.ts')
  const actor = library().sources[0].asset
  let writes = 0
  const before = globalThis.document
  t.after(() => {
    if (before) globalThis.document = before
    else delete globalThis.document
  })
  globalThis.document = {
    createElement: () => ({
      getContext: () => ({
        createImageData: () => ({ data: new Uint8Array(16) }),
        putImageData() {
          writes++
        },
      }),
    }),
  }
  const first = spriteSurface(actor)
  for (let i = 0; i < 60; i++)
    assert.equal(spriteSurface(reviseSprite(actor, { credit: String(i) })), first)
  assert.notEqual(spriteSurface(readSpriteAsset(structuredClone(actor))), first)
  assert.equal(writes, 2)
})

test('原图格子命中与取整后的绘制一致，四周留白和右下边线不算入选区', async () => {
  const { cellAt, sheetWindow } = await import('../src/maker/editor/art/cells.ts')
  const art = iris(),
    cells = { columns: 8, rows: 13 }
  const { left, top, width, height } = sheetWindow(art)
  for (let i = 0; i < 104; i++) {
    const x = left + (((i % 8) + 0.5) * width) / 8,
      y = top + ((Math.floor(i / 8) + 0.5) * height) / 13
    assert.equal(cellAt(art, cells, x, y), i + 1)
  }
  for (const [x, y] of [
    [left - 1, top],
    [left, top - 1],
    [left + width, top],
    [left, top + height],
    [NaN, NaN],
  ])
    assert.equal(cellAt(art, cells, x, y), undefined)
  assert.equal(cellAt(art, { columns: 8, rows: 1.5 }, left, top), undefined)
  assert.equal(sheetWindow({ width: 1, height: 4096 }).width, 1)
})
