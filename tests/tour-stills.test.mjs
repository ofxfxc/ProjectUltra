/** @file 禁止无意义的导出请求和污染耗时样本的组合。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { parseShotScale } from '../tools/tour/stills.mjs'
import { record } from '../tools/tour/output.mjs'
import { walk } from '../tools/tour/runner.mjs'

test('命令行只接受显式的整数倍，缺省保持原有报告', () => {
  assert.equal(parseShotScale(), undefined)
  for (const n of [2, 3, 4]) assert.equal(parseShotScale(String(n)), n)
  for (const v of ['', '1', '0', '5', '2e0', '2.5', '03', ' 3', '3\n', '-2', '2x', false, 3])
    assert.throws(() => parseShotScale(v), /shot-scale/)
})

test('用代码请求大图时也检查取值，拒绝无截图和计时参数', async () => {
  const plan = { title: '画册', locale: 'en', format: 'ultra.tour/1', steps: [{ frames: 1 }] }
  const args = [null, Buffer.alloc(0), plan]
  for (const n of [0, 1, 5, -2, 3.5, '3', null, NaN, Infinity])
    await assert.rejects(walk(...args, { shotScale: n }), /shot-scale/)
  await assert.rejects(walk(...args, { shotScale: 3 }), /标记截图/)
  for (const option of [{ profile: true }, { pace: true }, { peaks: 1 }, { limitUs: 20000 }])
    await assert.rejects(record(...args, null, { shotScale: 3, ...option }), /性能采样/)
})
