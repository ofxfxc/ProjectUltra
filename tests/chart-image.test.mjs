/** @file 弹幕造型的作用域、素材保留和预演一致性。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { WaveRun, spriteGrid } from '../src/engine/index.ts'
import { createSpriteAsset, reviseSprite } from '../src/author/index.ts'
import { glints, glintTags } from '../src/maker/art/market/glints.ts'
import { issue, gamePage, importFile } from '../src/maker/files.ts'
import { fresh } from '../src/maker/defaults.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { newCue, cuesLimit } from '../src/maker/project/chart/model.ts'
import { readChart } from '../src/maker/project/chart/read.ts'
import { projectiles, hasPicture, pictureOf, pictureKind } from '../src/maker/project/chart/image.ts'
import { inkScale, invisible } from '../src/maker/project/chart/ink.ts'
import { tilt } from '../src/maker/project/chart/painter.ts'
import { inspectTake, recordingFile } from '../src/maker/recording.ts'
import { binding, Palette } from '../src/maker/editor/chart/palette.ts'
import { Workspace } from '../src/maker/editor/art/workspace.ts'

const kit = { files: { 'src/page.html': '<!-- SCRIPT -->' }, font: '', script: '', version: 'test' }
const shot = (overrides = {}) => ({
  ...newCue('fire', []),
  repeat: 1,
  count: 1,
  speed: 0,
  y: 50,
  size: 10,
  warning: 0,
  ...overrides,
})
const page = (...cues) => ({ grid: false, duration: 1400, cues })
function draft() {
  const d = fresh()
  const pal = new Palette(d)
  const image = binding(pal.add('夜市', glints()))
  const chart = page(shot({ image }))
  d.waves[0].chart = chart
  pal.commit(d, chart)
  return { image, d, chart }
}
test('切换图集、撤销、取消不会污染原稿。应用时只提交新选中的图集', () => {
  const d = fresh(),
    orig = JSON.stringify(d)
  const pal = new Palette(d)
  const a = pal.add('夜市', glints()),
    b = pal.add('另一幅', reviseSprite(glints(), { credit: 'draft' }))
  assert.notEqual(a.id, b.id)
  assert.equal(a.id, pal.add('重复', glints()).id)
  assert.throws(() => pal.add('x'.repeat(65), reviseSprite(glints(), { credit: 'failure' })))
  assert.equal(pal.all.length, 2)
  pal.commit(d, page(shot()))
  assert.equal(JSON.stringify(d), orig)
  const chart = page(shot({ image: binding(b) }))
  pal.commit(d, chart)
  assert.deepEqual(
    d.art.sources.map((s) => s.id),
    [b.id],
  )
  const next = new Palette(d)
  const id = next.add('新图', glints()).id
  assert.equal(id, a.id)
  assert.equal(d.art.sources.length, 1)
  next.commit(d, chart)
  assert.equal(d.art.sources.length, 1)
})
test('仅弹幕使用的图集可从成品恢复。缺失在导出前指出波次和轨道，未引用原画从成品剔除', () => {
  const { image, d, chart } = draft()
  d.art.sources.push({
    id: 'unused',
    name: '草稿',
    asset: reviseSprite(glints(), { credit: 'do not ship' }),
  })
  const html = gamePage(d, kit)
  assert.ok(!html.includes('do not ship'))
  const imported = importFile(html)
  assert.equal(imported.art.sources.length, 1)
  const pics = [...projectiles(imported.waves)]
  assert.deepEqual(pics, [{ wave: 0, id: chart.cues[0].id, ...image }])
  assert.equal(hasPicture(imported.art, pics[0]), true)
  image.clip = 'toString'
  assert.equal(hasPicture(d.art, image), false)
  assert.equal(issue(d).reason, 'chart.missing')
  assert.deepEqual(issue(d).cue, { wave: 0, id: chart.cues[0].id })
  assert.throws(() => gamePage(d, kit), /text/)
  image.source = 'absent'
  assert.equal(issue(d).reason, 'chart.missing')
})
test('删除图集或标签前检查弹幕，未使用标签可以独立编辑', () => {
  const { d, image } = draft()
  const editor = new Workspace(d, 'party/lan')
  editor.bind(image.source)
  assert.throws(() => editor.removeTag(image.clip), /art.shot/)
  assert.throws(() => editor.remove(), /art.shot/)
  editor.removeTag('token')
  assert.equal(editor.current.row.asset.clips.token, undefined)
  assert.ok(d.art.sources[0].asset.clips.token)
})
test('动作引用、速度和缩放在轨道边界校验，回读和事件快照不持有原对象', () => {
  const { image, chart } = draft()
  for (const [key, v] of Object.entries({
    source: 'a/path',
    clip: ' no',
    scale: NaN,
    rate: 0,
    draw: 'none',
    turn: 'side',
  })) {
    const invalid = page(shot({ image: { ...image, [key]: v } }))
    assert.throws(() => readChart(invalid), new RegExp('image.' + key))
  }
  const clean = readChart(chart)
  assert.deepEqual(clean.cues[0].image, image)
  assert.notEqual(clean.cues[0].image, image)
})
test('全透明帧、极小缩放和大小动作混合的图集按标签适配，每种夜市图案的四帧都有像素', () => {
  const data = new Uint8Array(64 * 64 * 4)
  data[3] = 255
  const mix = createSpriteAsset(
    { width: 64, height: 64, data },
    {
      big: spriteGrid({ w: 64, h: 64, columns: 1 }, [0]),
      small: spriteGrid({ w: 8, h: 8, columns: 8 }, [0, 1, 8, 63]),
    },
  )
  assert.equal(inkScale(mix, 'big', 16, 24), 0.25)
  assert.equal(inkScale(mix, 'small', 16, 24), 2)
  const poses = mix.clips.small.frames
  assert.deepEqual(
    poses.map((v) => invisible(v.value, 2)),
    [false, true, true, true],
  )
  assert.ok(invisible(poses[0].value, 0.03))
  for (const name of glintTags) {
    const s = glints()
    const scale = inkScale(s, name, 10, 14)
    assert.equal(s.clips[name].frames.length, 4)
    for (const { value } of s.clips[name].frames) assert.equal(invisible(value, scale), false)
  }
  const bullet = { dx: 0, dy: 8, angle: -0.6 }
  assert.equal(tilt(bullet, 'flight'), Math.PI / 2)
  assert.equal(tilt(bullet, 'body'), -0.6)
  assert.equal(tilt(bullet, 'upright'), 0)
  assert.equal(tilt({ ...bullet, dy: 0 }, 'flight'), -0.6)
})
test('外观更换不改变擦弹与受击帧。监听器的改图仅限当次弹体，不把标签写进按键文件', () => {
  const { image, d, chart } = draft()
  chart.cues[0].x = 56
  chart.cues.push(shot({ id: 'cue-2', at: 350, image: { ...image, clip: 'lantern' } }))
  const run = new WaveRun(makeGame(d), 'dusk', 0)
  run.arena.scope.on('user:pier.cue', ({ data }) => {
    data.cue.image.clip = 'sprat'
  })
  run.arena.scope.on('user:pier.cued', ({ data }) => {
    data.cue.image.clip = 'blossom'
  })
  run.step()
  const b = run.arena.bullets[0]
  assert.equal(b.brush, pictureKind)
  assert.equal(pictureOf(b).clip, 'sprat')
  assert.equal(image.clip, 'lantern')
  while (run.step()) {}
  const tape = run.tape()
  run.dispose()
  const first = inspectTake(d, 0, tape)
  assert.equal(first.status, 'hit')
  assert.deepEqual([...new Set(first.cues.map((c) => c.kind))], ['graze', 'hit'])
  const record = recordingFile(first)
  assert.ok(!record.includes('lantern'))
  Object.assign(image, { clip: 'token', scale: 10, rate: 500, draw: 'beneath' })
  delete chart.cues[1].image
  const next = inspectTake(d, 0, JSON.parse(record))
  assert.deepEqual(next.cues, first.cues)
  assert.equal(next.status, first.status)
})
test('12 波 × 48 轨的长标签即使含 HTML 转义字符也能跨单页传递', () => {
  const { image, d } = draft()
  const clip = '<'.repeat(80)
  image.clip = clip
  image.source = d.art.sources[0].id = 'a'.repeat(48)
  d.art.sources[0].asset = reviseSprite(glints(), { clips: { [clip]: glints().clips.sprat } })
  const first = 'a'.repeat(32)
  d.waves = Array.from({ length: 12 }, () => ({
    ...d.waves[0],
    chart: page(
      ...Array.from({ length: cuesLimit }, (_, j) =>
        shot({
          id: j ? 'b'.repeat(30) + String(j).padStart(2, '0') : first,
          title: '<'.repeat(36),
          image,
          end: { x: 100, y: 100 },
          ...(j ? { when: { from: first, on: 'age', age: 500, limit: 1, consume: false } } : {}),
        }),
      ),
    ),
  }))
  const html = gamePage(d, kit)
  assert.equal(importFile(html).waves.at(-1).chart.cues.at(-1).image.clip, clip)
})
