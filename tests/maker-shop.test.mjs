import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from '../src/maker/defaults.ts'
import { newSupplies } from '../src/maker/project/supplies/model.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { counterPlugin } from '../src/maker/project/supplies/front.ts'
import {
  addOffer,
  openCounter,
  parents,
  roomFor,
  removeOffer,
} from '../src/maker/editor/supplies/desk.ts'
import { SupplyBook } from '../src/maker/editor/supplies/book.ts'

test('前置话题过滤自己和所有后续，删除需要先处理依赖，包括加工服务', () => {
  const f = openCounter(fresh())
  const list = () => f.tales.map((t) => t.id)
  for (let i = 0; i < 5; i++) addOffer(f, 'tales')
  const [a, b, c, d, e] = list()
  const [first, second, third, fourth, last] = f.tales
  second.after = a
  third.after = b
  fourth.after = b
  addOffer(f, 'formulas', 'tea')
  f.formulas[0].after = d
  const eligible = (t) => parents(f, t).map((p) => p.id)
  assert.deepEqual(eligible(first), [e])
  assert.deepEqual(eligible(second), [a, e])
  assert.deepEqual(eligible(third), [a, b, d, e])
  assert.deepEqual(eligible(last), [a, b, c, d])
  assert.deepEqual(eligible(f.formulas[0]), list())
  assert.equal(removeOffer(f, 'tales', 3), false)
  assert.ok(removeOffer(f, 'formulas', 0))
  assert.ok(removeOffer(f, 'tales', 3))
  assert.equal(removeOffer(f, 'tales', 1), false)
  assert.equal(list().includes(fourth.id), false)
})
test('编号上界跨复制、删除和导入仍然有效，复制后的配方不共享材料', () => {
  const f = openCounter(fresh())
  addOffer(f, 'formulas', 'tea')
  f.formulas[0].id = 'recipe-137'
  delete f.nextId
  assert.equal(addOffer(f, 'formulas', undefined, 0), 'recipe-138')
  f.formulas[1].pay[0].units = 33
  assert.equal(f.formulas[0].pay[0].units, 1)
  delete f.nextId
  assert.ok(removeOffer(f, 'formulas', 1))
  assert.equal(addOffer(f, 'formulas', 'tea'), 'recipe-139')
  f.nextId = 999999999
  assert.equal(addOffer(f, 'tales'), 'topic-999999999')
  assert.equal(roomFor(f, 'formulas'), false)
  assert.equal(addOffer(f, 'formulas', 'tea'), undefined)
})
test('暂用普通菜单仍保留引用；设置可以撤销和重做，且两种模式均可读回', () => {
  const d = fresh(),
    s = (d.supplies = newSupplies()),
    f = openCounter(d)
  addOffer(f, 'formulas', 'tea')
  s.shops.push({ id: 'shop-9', name: f.hello, stock: [], front: f })
  const book = new SupplyBook(d, 'shop-9')
  assert.ok(counterPlugin(book.data))
  book.edit((s, i) => (s.shops[i].front.paused = true))
  assert.equal(counterPlugin(book.data), undefined)
  assert.ok(book.undo())
  assert.ok(counterPlugin(book.data))
  assert.ok(book.undo(true))
  book.select('items')
  assert.deepEqual(book.references, ['shop-9'])
  assert.equal(book.remove(), false)
  book.save(d)
  assert.deepEqual(readDraft(d).supplies.shops[0].front, { ...f, paused: true })
})
