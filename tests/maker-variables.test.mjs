import test from 'node:test'
import assert from 'node:assert/strict'
import { keyActions } from '../src/player/index.ts'
import { I18n, Lifetime, plainSpeech } from '../src/engine/index.ts'
import { insertPrompt } from '../src/maker/editor/prompts.ts'
import { blankLiteral, invalidLiteral } from '../src/maker/variables.ts'
import { issue, publicDraft } from '../src/maker/files.ts'
import { stitch } from '../src/maker/examples/stitch/index.ts'
import { makeGame } from '../src/maker/project/game.ts'

test('插入主键提示不产生半个标记，选区和长度按原输入框的 UTF-16 下标处理', () => {
  const a = '拿起{bind:key.ok=Z}放下'
  const b = '{bind:key.back=X}'
  const n = a.length - 2
  for (const action of keyActions) {
    const insertion = insertPrompt('', 0, 0, action, 48)
    assert.ok(!invalidLiteral(insertion.text))
    assert.ok(!blankLiteral(insertion.text))
    assert.ok(!plainSpeech(insertion.text).includes('{'))
  }
  for (let i = 3; i < n; i++)
    assert.deepEqual(insertPrompt(a, i, i, 'back', 180), { text: b, start: 2, end: n })
  assert.deepEqual(insertPrompt(a, 1, n - 2, 'back', 180), { start: 1, end: n, text: b })
  assert.deepEqual(insertPrompt(a, 2, 2, 'back', 180), { start: 2, end: 2, text: b })
  assert.deepEqual(insertPrompt('🍋', 2, 2, 'back', b.length + 2), { start: 2, end: 2, text: b })
  assert.equal(insertPrompt('🍋', 2, 2, 'back', b.length + 1), undefined)
  assert.equal(insertPrompt('A', 2, 2, 'back', 20), undefined)
  assert.equal(insertPrompt('A', 0, 0, 'attack', 20), undefined)
})

test('编译及单页发布保留模板，预览和三语游戏分别显示默认与玩家标签', () => {
  const target = stitch()
  const raw = JSON.stringify(target)
  assert.equal(issue(target), undefined)
  const project = makeGame(publicDraft(target))
  const life = new Lifetime('controls')
  const tr = new I18n('en', project.locales)
  const write = tr.bindFields(life)
  const keys = ['prop-inch.line.6', 'stock.shop-7.front.pin.text', 'menuLine-2', 'enemy-1-menuLine-2']
  for (const locale of ['zh-CN', 'en', 'ja']) {
    tr.use(locale)
    write({})
    const plain = keys.map((k) => tr.t(k))
    write({ 'key.menu': 'R2', 'key.ok': 'L1' })
    for (const [i, k] of keys.entries()) {
      assert.ok(tr.t(k).includes(i < 2 ? 'R2' : 'L1'))
      assert.equal(plain[i], plainSpeech(project.locales[locale][k]))
    }
  }
  life.dispose()
  assert.equal(JSON.stringify(target), raw)
  assert.deepEqual(makeGame(publicDraft(target)).locales, project.locales)
})

test('创作页只在普通字段接受带缺省文字的变量。必填缺省不能是纯空白', () => {
  const d = stitch()
  const rule = d.tactics.rules.find((r) => r.menuLine)
  for (const text of [
    '{bind:key.ok}',
    '{bind:key.ok=}',
    '{reset}',
    '{bind:key.ok={wait:1}}',
    '{x}',
    '{bind:key\n=Z}',
  ]) {
    rule.menuLine.en = text
    assert.equal(issue(d).reason, 'braces', text)
  }
  rule.menuLine.en = 'Cast off at {bind:bell=6 PM}'
  assert.equal(issue(d), undefined)
  d.lines.en.title = '{bind:station= }'
  assert.equal(issue(d).reason, 'empty')
})
