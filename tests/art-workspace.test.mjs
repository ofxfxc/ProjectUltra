import test from 'node:test'
import assert from 'node:assert/strict'
import { Workspace } from '../src/maker/editor/art/workspace.ts'
import { viewpoint } from '../src/maker/editor/art/paper.ts'
import { returnPost } from '../src/maker/examples/post.ts'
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
test('单帧修改保留原图、同格的其他帧和往返时长。标记和后继只由逻辑轨执行', async () => {
  const { retime } = await import('../src/maker/art/timing.ts')
  const { cut } = await import('../src/maker/art/grid.ts')
  const { Animator } = await import('../src/engine/index.ts')
  const source = library().sources[0].asset
  const before = cut(source, 'tag', {
    columns: 4,
    rows: 1,
    order: '1,1,2',
    fps: 4,
    ping: true,
    loop: true,
  })
  const after = retime(before, 'tag', 1, { ms: 20, cue: '  tap  ', ease: 'smooth', next: '高兴' })
  const tag = after.clips.tag
  assert.equal(after.pixels, source.pixels)
  assert.deepEqual(after.clips.idle, before.clips.idle)
  assert.deepEqual(tag.frames[0], before.clips.tag.frames[0])
  assert.equal(tag.frames[1].duration, 0.02)
  assert.equal(tag.frames[1].ease, 'smooth')
  assert.equal(tag.frames[1].cue, 'tap')
  assert.equal(tag.repeat, 1)
  const actor = new Animator(after.clips, 'tag')
  const hits = actor.update(0.541)
  assert.deepEqual(
    hits.map((h) => [h.frame, h.cue]),
    [
      [1, 'tap'],
      [1, 'tap'],
    ],
  )
  assert.equal(actor.name, '高兴')
  const clean = retime(after, 'tag', 1, { repeat: 0, cue: '', ease: '', pingPong: false }).clips.tag
  assert.equal(clean.repeat, 'loop')
  assert.equal(clean.pingPong, false)
  assert.equal(clean.next, undefined)
  assert.deepEqual(Object.keys(clean.frames[1]), ['value', 'duration'])
  for (const edit of [
    { ms: 0 },
    { ms: Infinity },
    { repeat: -1 },
    { next: 'toString' },
    { cue: 'a\nb' },
  ])
    assert.throws(() => retime(before, 'tag', 0, edit))
})
test('切换常规姿势和事件播放不会改动另一种绑定，后继标记与不可达的循环能被检查', async () => {
  const { collectCues } = await import('../src/maker/editor/art/connections.ts')
  const { retime } = await import('../src/maker/art/timing.ts')
  const w = new Workspace(fresh(), 'enemy/enemy-0')
  w.load({ asset: library().sources[0].asset, name: '蜂', grid: false })
  w.action = 'hurt'
  w.link('挨打')
  w.input = 'targetAttack'
  w.link('高兴')
  w.change((_, r) => {
    const first = retime(r.asset, '高兴', 0, { cue: 'first', next: '挨打' })
    r.asset = retime(first, '挨打', 0, { cue: 'second', next: '高兴' })
  })
  assert.equal(track(w.model).name, '高兴')
  assert.deepEqual(collectCues(w.model.source.asset, w.route), { cues: new Set(['first']), loop: false })
  w.editRoute((r) => (r.follow = true))
  assert.deepEqual(collectCues(w.model.source.asset, w.route), {
    cues: new Set(['first', 'second']),
    loop: true,
  })
  w.input = ''
  assert.equal(track(w.model).name, '挨打')
  w.input = 'targetAttack'
  w.link('')
  assert.equal(w.current.binding.routes, undefined)
  w.undo()
  assert.equal(w.route.clip, '高兴')
  w.select('party/lan')
  assert.equal(w.input, '')
})

test('取景包住整组帧、脚底和偏移。宽度刚好填满时保留整像素', () => {
  const w = new Workspace(returnPost(), 'npc/prop-station')
  const model = w.model
  assert.deepEqual(viewpoint(model), { ax: 192, ay: 204, z: 1 })
  const { ax, ay, z } = viewpoint({
    ...model,
    source: { ...model.source, binding: { source: 'station', scale: 4, dx: 48, dy: -24 } },
  })
  assert.ok(z < 1)
  assert.ok(ax - (384 - 48) * z >= 0 && ax + (384 + 48) * z <= 384)
  assert.ok(ay - (304 + 24) * z >= 0 && ay <= 256)
  assert.ok(viewpoint(new Workspace(fresh(), 'walker/lan').model).z >= 2)
})
