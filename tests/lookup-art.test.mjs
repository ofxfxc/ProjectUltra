import test from 'node:test'
import assert from 'node:assert/strict'
import { EventBus, EventScope } from '../src/engine/index.ts'
import { pluginKit, applyArt, lookupArt } from '../src/player/index.ts'
import { library } from './art-helper.mjs'

test('插件可查询本局已安装的原画。按顺序回退且结果不泄露可变的内部引用', () => {
  const bus = new EventBus(),
    owner = new EventScope(bus, 'test')
  const kit = pluginKit()
  const book = library()
  const top = library()
  top.bindings = { 'walker/lan': { source: 'art-1' } }
  top.sources[0].name = '萤火虫'
  let plans = 0
  const remove = kit.applyArt(owner, book, {
    plan: () => {
      plans++
    },
  })
  book.sources[0].name = '新名字'
  const key = 'enemy/0'
  assert.equal(lookupArt(new EventBus(), key), undefined)
  assert.equal(kit.costumeBounds(bus, 'missing', 'enemy'), undefined)
  assert.equal(kit.costumeBounds(bus, 'constructor', 'enemy'), undefined)
  const outline = kit.costumeBounds(bus, key, 'enemy')
  const prior = { ...outline }
  outline.y = 999
  assert.deepEqual(kit.costumeBounds(bus, key, 'enemy'), prior)
  assert.equal(
    kit.costumeBounds(bus, 'walker/lan', 'walker').y,
    8 - kit.costumeBounds(bus, 'walker/lan', 'walker').h,
  )
  const hit = kit.lookupArt(bus, ['missing', key, 'walker/lan'])
  assert.equal(hit.key, key)
  assert.equal(hit.source.name, '熊蜂')
  assert.equal(hit.source.asset, book.sources[0].asset)
  hit.binding.aliases.hurt = '高兴'
  hit.binding.rate = 42
  hit.source.name = '更名'
  const fresh = lookupArt(bus, key)
  assert.equal(fresh.binding.aliases.hurt, '挨打')
  assert.equal(fresh.binding.rate, 135)
  assert.equal(fresh.source.name, '熊蜂')
  const stop = applyArt(owner, top)
  assert.equal(lookupArt(bus, 'walker/lan').source.name, '熊蜂')
  const layer = new EventScope(bus, 'scene')
  applyArt(layer, top, { priority: 1 })
  assert.equal(kit.lookupArt(bus, [key, 'walker/lan']).source.name, '萤火虫')
  layer.dispose()
  assert.equal(kit.lookupArt(bus, [key, 'walker/lan']).source.name, '熊蜂')
  assert.equal(plans, 0)
  remove()
  remove()
  assert.equal(lookupArt(bus, key), undefined)
  assert.equal(lookupArt(bus, 'walker/lan').source.name, '萤火虫')
  stop()
  assert.equal(owner.size, 0)
  assert.equal(lookupArt(bus, 'walker/lan'), undefined)
})

test('安装失败、提前移除及关闭作用域都不留下可查的绑定，插件可据此切换到自己的素材', () => {
  const bus = new EventBus(),
    owner = new EventScope(bus, 'test'),
    book = library()
  const kit = pluginKit()
  assert.throws(() => kit.applyArt(owner, book, { priority: Infinity }))
  assert.equal(owner.size, 0)
  assert.equal(lookupArt(bus, 'enemy/0'), undefined)
  kit.applyArt(owner, book)
  const key = 'walker/lan'
  const {
    source: { asset },
    binding,
  } = kit.lookupArt(bus, key)
  assert.equal(kit.readSpriteAsset(asset), asset)
  assert.equal(kit.spritePixels(asset).width, 4)
  const track = kit.bindSpriteTrack(owner, asset, {
    slots: [key],
    id: 'hello',
    initial: '高兴',
    style: kit.artStyle(kit.costumeFrame('walker'), binding),
  })
  assert.equal(track.name, '高兴')
  owner.dispose()
  kit.applyArt(owner, book)
  assert.equal(lookupArt(bus, key), undefined)
  assert.equal(owner.size, 0)
})
