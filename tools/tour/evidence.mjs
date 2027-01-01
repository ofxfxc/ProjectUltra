/** @file 只读取相册及批量报告的指定数据及原始画布截图，不执行输入中的 HTML 或脚本。 */
import { lstat, readFile, realpath } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { isDeepStrictEqual as same } from 'node:util'
import { difference, duration, fields, readTour } from './plan.ts'
import { digest, screenshot } from './runner.mjs'
import { review } from './verify/summary.ts'

const hex = /^[a-f0-9]{64}$/
const mib = 1024 * 1024
const text = (bytes) => new TextDecoder('utf-8', { fatal: true }).decode(bytes)

async function files(root) {
  const folder = await realpath(root)
  const entries = new Map()
  async function bytes(path, max, check = true) {
    const file = join(folder, path)
    if (relative(folder, await realpath(file)) !== relative(folder, file))
      throw Error('不能读取相册链接 ' + path)
    const info = await lstat(file)
    if (!info.isFile() || !info.size || info.size > max * mib)
      throw Error('报告文件大小或类型异常 ' + path)
    const b = await readFile(file)
    if (info.size !== b.length || (check && digest(b) !== entries.get(path)))
      throw Error('文件与 SHA256SUMS 不符 ' + path)
    return b
  }
  const manifest = await bytes('SHA256SUMS', 4, false)
  for (const line of text(manifest).trimEnd().split('\n')) {
    const m = /^([a-f0-9]{64})  ([a-zA-Z0-9_.\/-]+)$/.exec(line)
    if (!m || entries.has(m[2])) throw Error('相册校验清单异常')
    entries.set(m[2], m[1])
  }
  return {
    manifest: digest(manifest),
    bytes,
    json: async (path, max) => JSON.parse(text(await bytes(path, max))),
  }
}

async function photo(bytes, base, s) {
  if (!/^\d{3}\.png$/.test(s.file)) throw Error('请使用原始画面编号')
  const name = base + 'screens/' + s.file
  const b = screenshot(await bytes(name, 4))
  if (digest(b) !== s.sha256) throw Error('截图摘要不符 · ' + name)
  return b
}

function validate(plan, run, summary) {
  const id = summary?.id ?? '01'
  const at = plan.locale + ' · ' + id
  const actual = review(id, plan, run, summary?.words)
  if (
    run.format !== 'ultra.walk/1' ||
    run.title !== plan.title ||
    run.locale !== plan.locale ||
    run.changes[0]?.state?.language !== plan.locale ||
    !run.steps.length ||
    (summary && !same(actual, summary))
  )
    throw Error('录像摘要与本轮记录不符 · ' + at)
  let prior = 0,
    shots = 0
  for (const [n, e] of run.steps.entries()) {
    const step = plan.steps[n]
    const size = e.to - prior
    if (
      !same(e.step, step) ||
      e.index !== n + 1 ||
      !Number.isSafeInteger(e.to) ||
      e.from !== prior + 1 ||
      size < 0 ||
      size > duration(step) ||
      fields.some((k) => typeof e.state[k] !== 'string') ||
      (e.error
        ? typeof e.error !== 'string' || n + 1 !== run.steps.length || !run.error
        : !size ||
          (!step.until && size !== duration(step)) ||
          difference(step.until, e.state).length ||
          difference(step.expect, e.state).length)
    )
      throw Error('回放与计划不符 · ' + at + ' · ' + (n + 1))
    if (step.shot || e.error) {
      const shot = run.shots[shots++]
      if (
        !shot ||
        shot.index !== n + 1 ||
        shot.title !== (step.shot ?? '停止位置') ||
        shot.note !== step.note ||
        !hex.test(shot.sha256)
      )
        throw Error('原始画面缺失或错位 · ' + at)
    }
    prior = e.to
  }
  if (
    prior !== run.frame ||
    !same(run.state, run.steps.at(-1).state) ||
    shots !== run.shots.length ||
    !!run.error !== !!run.steps.at(-1).error
  )
    throw Error('回放末帧不符 · ' + at)
}

/** @brief 对照报告清单和逐步输入，分批取图。清单证明文件相互对应，无法认证作者。 */
export async function reports(path) {
  const { bytes, json } = await files(path)
  const base = await json('results.json', 16)
  if (
    base.format !== 'ultra.verify/1' ||
    !hex.test(base.html) ||
    !Array.isArray(base.routes) ||
    !base.routes.length ||
    base.routes.length > 24
  )
    throw Error('需要 tour:verify 报告目录')
  const locale = base.routes[0].locale
  for (const [i, r] of base.routes.entries()) {
    if (r.id !== String(i + 1).padStart(2, '0') || r.locale !== locale)
      throw Error('每份报告要使用同一种起始语言和连续的路线编号')
  }
  return {
    locale,
    html: base.html,
    count: base.routes.length,
    async trial(index) {
      const summary = base.routes[index],
        id = summary.id
      const plan = readTour(await json(id + '/route.json', 4))
      const run = await json(id + '/walk.json', 48)
      if (plan.sha256 !== base.html) throw Error('报告与玩家版本不符 · ' + id)
      validate(plan, run, summary)
      return { plan, run }
    },
    async image(index, s) {
      return photo(bytes, base.routes[index].id + '/', s)
    },
  }
}

/** @brief 重演前核实一份完整相册的计划、时间、逐步记录、状态变化和所有原图。 */
export async function readAlbum(path) {
  const { bytes, json, manifest } = await files(path)
  const plan = readTour(await json('route.json', 4))
  const run = await json('walk.json', 48)
  if (run.error) throw Error('参考相册在途中停止，不能用来核对后续成片')
  validate(plan, run)
  let event = -1
  for (const change of run.changes) {
    if (
      !Number.isSafeInteger(change.frame) ||
      change.frame <= event ||
      change.frame > run.frame ||
      fields.some((k) => typeof change.state[k] !== 'string')
    )
      throw Error('参考相册的状态变化异常')
    event = change.frame
  }
  if (run.changes[0].frame !== 0) throw Error('参考相册缺少初始画面标记')
  let current = 0
  for (const e of run.steps) {
    while (run.changes[current + 1]?.frame <= e.to) current++
    if (!same(run.changes[current].state, e.state)) throw Error('步骤与状态变化不符 · ' + e.index)
  }
  for (const shot of run.shots) await photo(bytes, '', shot)
  return { manifest, plan, run }
}
