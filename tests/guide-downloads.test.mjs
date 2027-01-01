import assert from 'node:assert/strict'
import { test } from 'node:test'
import { downloads } from '../tools/creator/downloads.mjs'

test('手册中的当前版附件名须存在，保留旧版、外站与链接后的查询参数', () => {
  const base = 'https://github.com/ofxfxc/ProjectUltra/releases/download/'
  const refs = new Map([
    [
      'docs/demo.md',
      [
        '[上次](' + base + 'v0.8/old.zip)',
        '[别处](' + base.replace('ofxfxc', 'another') + 'v0.9/other.html)',
        '[开始](' + base + 'v0.9/a%20b.html?lang=en#play)',
        '[套件](' + base + 'v0.9/Kit.zip)',
      ].join('\n'),
    ],
  ])
  assert.deepEqual(downloads('v0.9', refs, ['a b.html', 'Kit.zip']), new Set(['a b.html', 'Kit.zip']))
  assert.throws(() => downloads('v0.9', refs, ['a b.html', 'kit.zip']), /docs\/demo.md:4 → Kit.zip/)
})
