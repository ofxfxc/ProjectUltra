/** @file 按真实产品范围组装可核对的事项。不产生审批结论。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  format,
  products,
  regions,
  stores,
  features,
  templates,
  rights,
} from '../tools/launch/profile.ts'
import { list, load } from '../tools/launch/plan.ts'
import { sources } from '../tools/launch/sources.ts'
import { groups } from '../tools/launch/tasks.ts'
import { emptyQuote, totals, totalText } from '../tools/launch/budget.ts'

const engine = { ...templates.library, regions: ['cn'] }
const game = { ...templates.story, regions: ['cn'] }
const includes = (p, id) => list(p).some((row) => row.id === id)
const example = {
  format: format,
  name: 'UL',
  version: 'v0.18',
  profile: engine,
  entries: {},
  budget: [],
}

test('纯引擎、携带可玩作品的工具与独立游戏分别给出不同准备路径', () => {
  assert.ok(includes(engine, 'cn-file'))
  for (const id of ['path', 'cn-license', 'game', 'cn-footage', 'cn-minors']) {
    assert.equal(includes(engine, id), false)
    assert.ok(includes(game, id))
    assert.ok(includes({ ...engine, features: ['example'] }, id))
    assert.equal(includes({ ...engine, product: 'editor', features: ['plugins'] }, id), false)
    assert.ok(includes(templates.editor, id))
  }
  assert.ok(includes({ ...game, rights: 'fan' }, 'clear'))
  assert.ok(includes({ ...game, rights: 'licensed' }, 'contract'))
  assert.equal(includes({ ...game, rights: 'licensed' }, 'clear'), false)
  assert.ok(includes({ ...game, stores: ['apple'] }, 'cn-apple'))
  assert.equal(includes({ ...engine, stores: ['apple'] }, 'cn-apple'), false)
  assert.equal(includes({ ...engine, regions: ['us'] }, 'cn-file'), false)
  assert.ok(includes({ ...game, regions: ['eu'], stores: ['steam'] }, 'germany'))
  assert.equal(includes({ ...game, regions: ['eu'], stores: ['apple'] }, 'germany'), false)
  assert.ok(includes({ ...game, regions: ['us'], stores: ['steam'], features: ['live'] }, 'us-human'))
  assert.ok(includes({ ...game, features: ['random'] }, 'billing'))
})
test('市场、渠道、产品和权利组合的编号唯一，来源存在，步骤有序', () => {
  const found = new Set()
  for (const product of Object.keys(products))
    for (const right of Object.keys(rights))
      for (const r of Object.keys(regions))
        for (const s of Object.keys(stores)) {
          const p = {
            product,
            rights: right,
            regions: [r],
            stores: [s],
            features: Object.keys(features).filter((k) => product !== 'game' || k !== 'example'),
          }
          const rows = list(p)
          assert.equal(rows.length, new Set(rows.map((t) => t.id)).size)
          assert.equal(rows.at(-1).id, 'handoff')
          let index = -1
          for (const t of rows) {
            const pos = Object.keys(groups).indexOf(t.section)
            assert.ok(pos >= index && pos >= 0)
            index = pos
            assert.ok(t.title && t.details && t.record && t.links.length)
            for (const key of t.links) {
              const [label, url] = sources[key]
              assert.ok(label)
              assert.equal(new URL(url).protocol, 'https:')
              found.add(key)
            }
          }
        }
  assert.deepEqual(found, new Set(Object.keys(sources)))
})
test('记录外部输入不能带来新规则、链接、错用其他地区的进度或超长文本', () => {
  assert.deepEqual(load(example), example)
  for (const bad of [
    { format: 'old' },
    { profile: { ...engine, regions: [] } },
    { profile: { ...engine, stores: ['source', 'source'] } },
    { profile: { ...game, features: ['example'] } },
    { profile: { ...game, product: 'constructor' } },
    { entries: { 'cn-license': { state: 'ready', note: 'OK' } } },
    { entries: { 'cn-file': { state: 'ready', note: 'OK', url: 'x' } } },
    { entries: JSON.parse('{"__proto__":{}}') },
    { name: 'x\n' },
    { version: 'x'.repeat(50) },
    { budget: [{ type: 'us' }] },
  ])
    assert.throws(() => load({ ...example, ...bad }))
})
test('估算按每件每类计数，超项、币种和非法输入分开处理', () => {
  const cn = emptyQuote('cn')
  assert.deepEqual(totals([]), { CNY: 0, USD: 0, EUR: 0, GBP: 0, JPY: 0 })
  assert.deepEqual(totals([{ ...cn, count: 2, items: 10 }]), {
    CNY: 540,
    USD: 0,
    EUR: 0,
    GBP: 0,
    JPY: 0,
  })
  assert.deepEqual(
    totals([
      { ...cn, count: 2, items: 11 },
      { ...emptyQuote('us'), count: 2, classes: 3 },
      emptyQuote('eco'),
      emptyQuote('steam'),
    ]),
    { CNY: 594, USD: 2265, EUR: 0, GBP: 0, JPY: 0 },
  )
  for (const b of [
    { count: NaN },
    { count: 0 },
    { count: 1.2 },
    { items: '3' },
    { items: -101 },
    { classes: 2 },
    { type: 'toString' },
  ])
    assert.throws(() => totals([{ ...cn, ...b }]))
  assert.throws(() => totals(Array(25).fill(cn)))
})

test('打包后能读回，工作索引不会泄漏到中英文接洽提纲，金额与脚本输入均不执行', async () => {
  const { pack } = await import('../tools/launch/archive.ts')
  const { unzipSync, strFromU8 } = await import('fflate')
  const p = load({
    ...example,
    profile: game,
    name: '=1+1',
    entries: { 'cn-file': { state: 'ask', note: '=DRAFT-INDEX' } },
    budget: [{ ...emptyQuote('cn'), items: 11 }],
  })
  const files = unzipSync(pack(p))
  assert.equal(Object.keys(files).length, 6)
  const text = (n) => strFromU8(files[n])
  assert.deepEqual(load(JSON.parse(text('plan.json'))), p)
  assert.match(text('01-办理清单.csv'), /'=DRAFT-INDEX/)
  assert.match(text('00-说明.txt'), /297/)
  assert.match(text('04-联系提纲.txt'), /实名防沉迷/)
  assert.doesNotMatch(text('04-联系提纲.txt'), /DRAFT-INDEX/)
  assert.match(text('04-联系提纲.txt'), /Distribution requirements/)
  assert.match(text('03-参考入口.csv'), /nppa.gov.cn/)
  assert.throws(() => pack({ ...p, entries: { ...p.entries, unsure: { state: 'ready', note: '' } } }))
})

test('分发的空白模板拒绝内部索引、预算和预先确认的权利', async () => {
  const { launchGuide } = await import('../tools/launch/build.mjs')
  for (const patch of [
    { entries: { 'cn-file': { state: 'ask', note: '内部编号' } } },
    { budget: [emptyQuote('cn')] },
    { profile: { ...engine, rights: 'fan' } },
  ]) {
    await assert.rejects(() => launchGuide({ ...example, ...patch }), /新计划/)
  }
  await assert.rejects(() => launchGuide({ ...example, secret: '私密' }))
  const title = '</script><script>bad()</script>$&'
  const output = await launchGuide({ ...example, name: title })
  assert.ok(!output.includes(title))
  const embedded = output.match(/id="starting-plan">([^<]+)<\/script>/)
  assert.deepEqual(JSON.parse(embedded[1]), load({ ...example, name: title }))
  assert.equal((await launchGuide()).includes('id="starting-plan"'), false)
})

test('普通商标的直接申请和后续费用分别测算，各地类别数和费用按原币保留', async () => {
  const row = (type, classes, count = 1) => ({ ...emptyQuote(type), classes, count })
  const cn = { ...emptyQuote('cnPaper'), items: 12, count: 3 }
  const fee = (type, n, m = 1) => totals([row(type, n, m)])
  assert.equal(totals([cn]).CNY, 1080)
  assert.equal(fee('eu', 1).EUR, 850)
  assert.equal(fee('eu', 2).EUR, 900)
  assert.equal(fee('eu', 3, 2).EUR, 2100)
  assert.equal(fee('uk', 1).GBP, 205)
  assert.equal(fee('uk', 3, 2).GBP, 650)
  assert.equal(fee('jp', 1).JPY, 12000)
  assert.equal(fee('jp', 2, 2).JPY, 41200)
  assert.equal(fee('jpGrant', 2).JPY, 65800)
  const budget = [
    cn,
    row('jp', 2),
    row('jpGrant', 1),
    row('uk', 2),
    row('us', 3),
    row('eu', 3),
    row('usUse', 1),
    row('usExtend', 2),
  ]
  assert.deepEqual(totals(budget), { CNY: 1080, USD: 1450, GBP: 265, JPY: 53500, EUR: 1050 })
  assert.equal(totalText([row('eu', 2), row('jp', 1)]), 'EUR 900　/　JPY 12000')
  for (const t of ['usUse', 'usExtend', 'uk', 'eu', 'jp', 'jpGrant']) {
    assert.throws(() => fee(t, 46))
    assert.throws(() => totals([{ ...row(t, 1), items: 2 }]))
    assert.throws(() => totals([{ ...row(t, 1), price: 1 }]))
  }
  assert.throws(() => totals([{ ...cn, classes: 2 }]))
  const { pack } = await import('../tools/launch/archive.ts')
  const { unzipSync, strFromU8 } = await import('fflate')
  const saved = unzipSync(pack({ ...example, budget }))
  assert.ok(strFromU8(saved['00-说明.txt']).includes(totalText(budget)))
  const table = strFromU8(saved['02-费用试算.csv'])
  assert.ok(table.includes('"3","1","12","CNY","1080"'))
  assert.ok(table.includes('"1","2","","JPY","20600"'))
  assert.ok(table.includes('"1","3","","EUR","1050"'))
  assert.deepEqual(load(JSON.parse(strFromU8(saved['plan.json']))).budget, budget)
})
