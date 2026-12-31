import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { StoryUI } from '../src/player/story.ts'
import { styles } from '../src/player/styles.ts'
import { newRule } from '../src/maker/project/logic/model.ts'
import { wire } from '../src/maker/project/signals.ts'
import { fresh } from '../src/maker/defaults.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { readSpeech } from '../src/maker/project/speech.ts'
import { newPiece } from '../src/maker/project/pieces.ts'
import { readReel, resolveReel } from '../src/maker/project/reel.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { sample } from '../src/maker/art/sample.ts'
import { gamePage, issue, importFile } from '../src/maker/files.ts'
import { Book } from '../src/maker/editor/speech/book.ts'
const words = { 'zh-CN': '海鸥', en: 'Seagull', ja: 'カモメ' }
const data = () => ({
  background: '#342912',
  tracks: [
    {
      kind: 'caption',
      text: { ...words },
      at: 0,
      duration: 1000,
      cue: 'signal',
      alpha: 80,
      align: 'left',
      size: 28,
      width: 300,
      fadeIn: 200,
    },
    {
      kind: 'plate',
      at: 500,
      duration: 1000,
      color: '#f0f0f0',
      w: 140,
      h: 250,
      ease: 'smooth',
      angle: 18,
      endAngle: -18,
    },
  ],
})
const item = () => ({
  ...newPiece('prop-125', { x: 125, y: 328 }, 'talk'),
  speech: [{ text: { ...words }, reel: data(), send: { channel: 'B', write: 'on' } }],
})
const draft = () => readDraft({ ...fresh(), multilingual: true, pieces: [item()] })

test('分镜只随已编排的台词提交。复制、修改、撤销不串轨道。非法时间、颜色和标签定位到字段', () => {
  const d = draft()
  const b = new Book(d.pieces[0], 'en')
  b.insert(true)
  b.update((row) => (row.reel.tracks[0].text.en = 'Late train'))
  assert.equal(b.rows[0].reel.tracks[0].text.en, 'Seagull')
  assert.ok(b.undo())
  assert.deepEqual(b.row.reel, data())
  assert.throws(() => readSpeech([{ ...b.row, auto: true }], 'lines'), /lines\.0\.auto/)
  const check = (o, k) =>
    assert.throws(
      () => readReel({ tracks: [{ ...data().tracks[0], ...o }] }),
      new RegExp('reel.tracks.0.' + k),
    )
  check({ at: -1 }, 'at')
  check({ at: 119999 }, 'duration')
  check({ alpha: NaN }, 'alpha')
  check({ kind: 'sprite', source: 'path/secret', clip: 'idle' }, 'source')
  check({ color: 'red' }, 'color')
  check({ sound: 'not a sound' }, 'sound')
  check({ cue: ' ' }, 'cue')
  check({ text: { ...words, ja: 'a'.repeat(201) } }, 'text.ja')
  assert.throws(() => readReel({ tracks: new Array(3) }), /tracks.0/)
  assert.throws(() => readReel({ tracks: new Array(25).fill(data().tracks[1]) }), /tracks/)
  assert.equal(resolveReel(data(), (t) => t.ja).tracks[0].text, 'カモメ')
})
test('分镜用词典，跳过后只回到发言，确认对白才改变开关', () => {
  const d = draft()
  const g = new Game(makeGame(d))
  const cues = []
  g.scope.on('scene:cue', (e) => cues.push(e.data.cue))
  assert.equal(g.world.interact('prop-125'), true)
  const id = g.world.dialogue.scene
  assert.equal(id, 'prop-125.line.0.reel')
  assert.equal(g.i18n.t(id + '.0'), '海鸥')
  g.i18n.use('ja')
  assert.equal(g.i18n.t(id + '.0'), 'カモメ')
  const ui = new StoryUI(
    {
      save() {},
      restore() {},
      measureText(v) {
        return { width: 10 * v.length }
      },
    },
    {},
  )
  const step = (...keys) => ui.step(g, 0.01, new Set(), new Set(keys))
  step()
  assert.equal(ui.playing, true)
  assert.deepEqual(cues, ['signal'])
  step('back')
  assert.equal(g.world.has('pier.circuit.B'), false)
  assert.equal(ui.playing, false)
  assert.ok(g.world.dialogue)
  assert.equal(styles.scene.resolve(g.events, {}, { id: 'other', game: g }).create, undefined)
  step('ok')
  step('ok')
  assert.equal(g.world.dialogue, undefined)
  assert.equal(g.world.has('pier.circuit.B'), true)
  assert.equal(g.diagnostics.issues.length, 0)
})
test('发行定位到物件、行与轨。单语页只保留所选字幕，保留专给分镜使用的图集，删除未用的图片', () => {
  const d = draft(),
    tracks = d.pieces[0].speech[0].reel.tracks
  tracks[0].text.ja = ''
  assert.equal(issue(d).track, 0)
  tracks[0].text.ja = '非公開の字幕'
  tracks.push({ kind: 'sprite', at: 0, duration: 500, source: 'motion', clip: 'absent' })
  assert.equal(issue(d).reason, 'reel.missing')
  assert.equal(issue(d).track, 2)
  const asset = sample()
  d.art = {
    format: 'ultra.art/1',
    sources: ['motion', 'unused'].map((id) => ({ id, name: id, asset })),
    bindings: {},
  }
  assert.equal(issue(d).reason, 'reel.missing')
  tracks[2].clip = Object.keys(asset.clips)[0]
  assert.equal(issue(d), undefined)
  d.multilingual = false
  const page = gamePage(d, { files: { 'src/page.html': '<!-- SCRIPT -->' }, script: '' })
  assert.ok(!page.includes('非公開の字幕'))
  const copy = importFile(page)
  assert.deepEqual(
    copy.art.sources.map((s) => s.id),
    ['motion'],
  )
  assert.equal(copy.pieces[0].speech[0].reel.tracks[0].text.ja, '')
  assert.equal(tracks[0].text.ja, '非公開の字幕')
})

test('曲线与朝向通过分镜序列化保留，非法偏移或朝向单独报告', () => {
  const r = data()
  const track = r.tracks[1]
  Object.assign(track, { bendX: -400, bendY: 3060, tangent: true })
  assert.deepEqual(readReel(r, 'scene'), r)
  for (const [key, value] of Object.entries({ bendX: 3073, bendY: NaN, tangent: 1 })) {
    const raw = structuredClone(r)
    raw.tracks[1][key] = value
    assert.throws(() => readReel(raw, 'scene'), new RegExp('scene.tracks.1.' + key))
  }
})

for (const skip of [false, true])
  test('房间可以区分完整、跳过和未到达的分镜标记 ' + skip, () => {
    const d = draft()
    d.map.guide = false
    d.map.behavior = 'absent'
    d.pieces[0].speech[0].reel.tracks[1].cue = 'last'
    const listen = (id, topic, channel, actor = 'prop-125') => ({
      ...newRule([]),
      id,
      tests: [{ type: 'heard', topic, actor, within: 0 }],
      actions: [{ type: 'wire', channel, write: 'on', phase: 'enter' }],
    })
    d.logic = [
      listen('start', 'scene.start', 'C'),
      listen('complete', 'scene.finish', 'D'),
      listen('skip', 'scene.skip', 'E'),
      listen('first', 'cue.signal', 'F'),
      listen('late', 'cue.last', 'G'),
      listen('other', 'cue.signal', 'H', '$hero'),
    ]
    const g = new Game(makeGame(readDraft(d)))
    assert.ok(g.world.interact('prop-125'))
    const ui = new StoryUI(
      {
        save() {},
        restore() {},
        measureText(v) {
          return { width: v.length * 10 }
        },
      },
      {},
    )
    const step = (...k) => ui.step(g, 1 / 60, new Set(), new Set(k))
    step()
    assert.ok(ui.playing)
    if (skip) step('back')
    else for (let i = 0; i < 100; i++) step()
    assert.ok(!ui.playing)
    const flags = () => [...'BCDEFGH'].filter((c) => g.world.has(wire(c))).join('')
    assert.equal(flags(), '')
    step('ok')
    step('ok')
    for (let i = 0; i < 3; i++) step()
    assert.equal(flags(), skip ? 'BCEF' : 'BCDFG')
    assert.deepEqual(g.diagnostics.issues, [])
    g.dispose()
  })
