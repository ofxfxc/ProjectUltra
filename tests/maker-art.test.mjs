/** @file 从编辑历史、导入导出到运行时的原画集成。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { unzipSync, strFromU8 } from 'fflate'
import { library } from './art-helper.mjs'
import { Game, spriteGrid } from '../src/engine/index.ts'
import { createSpriteAsset } from '../src/author/index.ts'
import { layers } from '../src/player/index.ts'
import { drawCast } from '../src/kit/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { History } from '../src/maker/editor/history.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { fixtureArt } from '../src/maker/project/costumes.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { gameArchive, gamePage, importFile, draftText } from '../src/maker/files.ts'

const kit = {
  files: {
    'src/page.html':
      '<html lang="zh-CN"><title>Demo</title>ULTRA_FONT<!-- NOTICES --><!-- SCRIPT --></html>',
    'vendor/NOTICES.txt': 'OK',
  },
  font: 'QQ==',
  tgz: 'dGFy',
  library: 'ultra.tgz',
  script: '/* compiled */',
}

test('旧稿不增加字段。原画共享冻结像素，动作别名随撤销与重做回滚', () => {
  const d = fresh()
  assert.ok(!('art' in readDraft(d)))
  const h = new History(d)
  const art = library()
  h.edit((d) => (d.art = art))
  const last = h.draft
  const asset = last.art.sources[0].asset
  h.edit((d) => (d.art.bindings['enemy/0'].aliases.hurt = '高兴'))
  assert.equal(h.draft.art.sources[0].asset, asset)
  assert.equal(h.replace(importFile(draftText(h.draft))), false)
  assert.equal(h.move(false), true)
  assert.equal(h.draft, last)
  assert.equal(h.draft.art.bindings['enemy/0'].aliases.hurt, '挨打')
  assert.equal(h.move(true), true)
  assert.equal(h.draft.art.bindings['enemy/0'].aliases.hurt, '高兴')
  assert.throws(() => h.edit((d) => (d.art.sources = [])), /source/)
  assert.equal(h.draft.art.sources[0].asset, asset)
  assert.equal(h.move(false), true)
  assert.equal(h.move(false), true)
  assert.ok(!('art' in h.draft))
})
test('美术插件接管贴图但不清除标记。作用域释放后不残留素材', (t) => {
  const d = fresh()
  d.art = library()
  const game = new Game(makeGame(d))
  assert.ok(layers.walker.active(game.events))
  const calls = []
  const old = globalThis.document
  t.after(() => {
    if (old === undefined) delete globalThis.document
    else globalThis.document = old
  })
  const c = {
    globalAlpha: 1,
    save() {},
    restore() {},
    translate() {},
    scale() {},
    drawImage() {
      calls.push('art')
    },
    createImageData(w, h) {
      return { data: new Uint8Array(w * h * 4) }
    },
    putImageData() {},
  }
  globalThis.document = {
    createElement() {
      return { getContext: () => c }
    },
  }
  drawCast(c, game, 0, {
    walker: (_, i) => calls.push('actor/' + i),
    objects: (_, n) => calls.push(n.id),
    mark: (_, n) => calls.push('!' + n.id),
  })
  assert.ok(calls.includes('art'))
  assert.ok(calls.includes('actor/1'))
  assert.ok(!calls.includes('actor/0'))
  assert.equal(calls[calls.indexOf('guide') + 1], '!guide')
  assert.deepEqual(game.diagnostics.issues, [])
  game.dispose()
  assert.ok(!layers.walker.active(game.events))
})
test('通道控制的物件与其他 NPC 用相同的贴图入口。无信号不增加动作', () => {
  const pick = { poses: [{ name: 'idle' }] }
  const view = { place: 'npc', npc: {}, game: { world: { has: (id) => id === 'one' } } }
  fixtureArt(pick, view)
  assert.deepEqual(pick.poses, [{ name: 'idle' }])
  view.npc.data = { signal: 'one' }
  fixtureArt(pick, view)
  assert.equal(pick.poses[0].name, 'on')
  view.npc.data.signal = 'two'
  fixtureArt(pick, view)
  assert.equal(pick.poses[0].name, 'off')
})
test('超出原有文字区大小的图集可离线发布、回读和打包。未分配草图只留在编辑稿', () => {
  const d = fresh()
  let seed = 1
  const width = 256,
    height = 256
  const data = Uint8Array.from(
    { length: width * height * 4 },
    () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 24,
  )
  const art = (d.art = library())
  art.sources.push({ ...art.sources[0], name: 'Private', id: 'unbound' })
  art.sources[0].asset = createSpriteAsset(
    { width, height, data },
    {
      idle: spriteGrid({ w: 16, h: 16, columns: 16 }, [0, 1, 2, 3]),
      挨打: spriteGrid({ w: 16, h: 16, columns: 16 }, [4]),
    },
    '</script><scRipt> SOURCE',
  )
  assert.ok(art.sources[0].asset.pixels.length > 262144)
  const json = draftText(d)
  assert.equal(importFile(json).art.sources.length, 2)
  const html = gamePage(d, kit)
  assert.ok(!html.includes('Private'))
  assert.equal(html.split('</script>').length, 3)
  const a = importFile(html)
  assert.equal(a.art.sources.length, 1)
  assert.deepEqual(a.art.sources[0], art.sources[0])
  assert.throws(() => importFile(html.replace('{"format"', ' '.repeat(300000) + '{"format"')), /size/)
  const zip = unzipSync(gameArchive(d, kit))
  assert.equal(strFromU8(zip['index.html']), html)
  assert.deepEqual(importFile(strFromU8(zip['src/draft.json'])), a)
})
