import test from 'node:test'
import assert from 'node:assert/strict'
import { library } from './art-helper.mjs'
import { readArtBook, reviseSprite } from '../src/author/index.ts'
import {
  assign,
  register,
  alias,
  removeSource,
  pieceArt,
  resolveSource,
} from '../src/maker/art/library.ts'

test('反复导入同一图集只保存一份。独立分配、更换、取消与删除可恢复继承关系', () => {
  const d = {},
    asset = library().sources[0].asset
  const id = register(d, '原画', asset)
  assert.equal(register(d, '副本', asset), id)
  const id2 = register(d, '原画', reviseSprite(asset, { credit: 'B' }))
  assert.notEqual(id, id2)
  assign(d, 'party/m', id)
  const keys = ['card/m', 'party/m']
  assert.equal(resolveSource(d.art, keys).inherited, true)
  assign(d, 'card/m', id)
  const row = d.art.bindings['card/m']
  row.dx = 9
  alias(row, 'hurt', '高兴')
  alias(row, 'talk', '挨打')
  alias(row, 'talk', '')
  assert.equal(Object.keys(row.aliases).length, 1)
  assert.equal(resolveSource(d.art, keys).inherited, false)
  assign(d, 'card/m', id2)
  const copy = readArtBook(d.art)
  assert.equal(copy.bindings['card/m'].dx, 9)
  assert.equal(copy.bindings['card/m'].aliases, undefined)
  removeSource(d, id2)
  assert.equal(resolveSource(d.art, keys).inherited, true)
  assign(d, 'party/m', '')
  assert.equal(resolveSource(d.art, keys), undefined)
  removeSource(d, id)
  assert.equal(d.art, undefined)
})
test('物件副本、原件与掉落可以共享像素但有单独动作。删除后没有悬空引用', () => {
  const d = { art: library() }
  for (const key of ['npc/a', 'npc/a-prize']) {
    assign(d, key, 'art-1')
    alias(d.art.bindings[key], 'on', '高兴')
  }
  pieceArt(d, 'a', 'b')
  alias(d.art.bindings['npc/b'], 'on', '挨打')
  const before = readArtBook(d.art)
  assert.equal(before.bindings['npc/a'].aliases.on, '高兴')
  assert.equal(before.bindings['npc/b-prize'].aliases.on, '高兴')
  pieceArt(d, 'a')
  const after = readArtBook(d.art)
  assert.equal(after.bindings['npc/a'], undefined)
  assert.equal(after.bindings['npc/a-prize'], undefined)
  assert.equal(after.bindings['npc/b'].aliases.on, '挨打')
  assert.equal(after.sources.length, 1)
})
