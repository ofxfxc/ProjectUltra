/** @file 在全新、断网的 Chromium 上操作作者自己的单页。只采集游戏画布和有限的界面状态。 */
import { checkStills } from './stills.mjs'
import { createHash } from 'node:crypto'
import { physicalCode as code } from './controls.ts'
import { isCadence } from './timings/cadence.ts'
import { valid } from './timings/stats.ts'
import { installInk } from './words/probe.ts'
import { installClock } from './clock.ts'
import { difference, duration, readTour } from './plan.ts'

export const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')

/** @brief 接受采样时的 Base64 或实机相册中的原始 PNG，核对尺寸和文件上限。 */
export function screenshot(value, scale = 1) {
  const bytes = Buffer.isBuffer(value) ? value : Buffer.from(value, 'base64')
  if (
    bytes.length < 32 ||
    bytes.length > 4194304 * scale * scale ||
    !bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) ||
    bytes.readUInt32BE(16) !== 768 * scale ||
    bytes.readUInt32BE(20) !== 432 * scale
  )
    throw new Error('需要 ' + 768 * scale + ' × ' + 432 * scale + ' 的 PNG 游戏画面')
  return bytes
}

/** @brief 重现单步输入。按住期间等待实际状态，超时后保留末帧供定位。 */
async function act(page, step, result, movie, next, timings, capture, cadence, words) {
  if (step.button) await page.evaluate((k) => window.ultraTour.button(k), step.button)
  const held = [...(step.carry ?? [])]
  let remaining = duration(step)
  try {
    for (const key of step.keys ?? []) {
      if (held.includes(key)) continue
      await page.keyboard.down(code(key))
      held.push(key)
    }
    while (remaining > 0) {
      const target = capture?.frames.find((f) => f > result.frame)
      const size = Math.min(remaining, movie ? 16 : 90, target ? target - result.frame : Infinity)
      const batch = await page.evaluate(([n, to]) => window.ultraTour.step(n, to), [size, step.until])
      const count = batch.frame - result.frame
      if (!Number.isInteger(count) || count < 1 || count > size) throw new Error('验收时钟没有正常推进')
      if (timings) {
        const values = batch.timings
        if (!valid(values, count)) throw new Error('耗时样本与实际帧数不符')
        if (cadence) {
          if (!valid(batch.gapUs, count) || (!result.frame && batch.gapUs[0] !== 0))
            throw Error('刷新间隔与实际帧数不符')
          cadence.boundaries.push(result.frame + 1)
          cadence.gapUs.push(...batch.gapUs)
        }
        timings.push(...values)
      }
      remaining -= count
      result.frame = batch.frame
      words?.batch(batch.frame, count, result.state, batch.changes, batch.ink)
      result.state = batch.state
      result.changes.push(...batch.changes)
      if (movie) {
        if (batch.images.length !== count) throw new Error('画面与时钟步数不符')
        for (const b of batch.images) await movie.push(b === null ? null : screenshot(b))
      }
      if (target === batch.frame)
        capture.take(target, screenshot(await page.evaluate(() => window.ultraTour.snapshot())))
      if (batch.matched) break
    }
  } finally {
    for (const key of held.reverse()) if (!next?.carry?.includes(key)) await page.keyboard.up(code(key))
  }
}

function outcome(step, state) {
  const waiting = difference(step.until, state)
  const items = waiting.length ? waiting : difference(step.expect, state)
  if (items.length)
    return (
      (waiting.length ? '等待超时' : '画面不符') +
      ' · ' +
      items
        .map(
          (d) => d.field + ' 预期 ' + JSON.stringify(d.expected) + '，实际 ' + JSON.stringify(d.actual),
        )
        .join(' / ')
    )
}

async function prepare(context, html, locale, movie, warnings, profile, pace, words) {
  const page = await context.newPage()
  const url = 'https://local.invalid/play?lang=' + encodeURIComponent(locale)
  let served = false
  await context.route('**/*', (r) => {
    if (!served && r.request().url() === url && r.request().isNavigationRequest()) {
      served = true
      return r.fulfill({ body: html, contentType: 'text/html;charset=utf-8' })
    }
    if (warnings.length < 10) warnings.push('阻止了额外的页面或网络请求')
    return r.abort()
  })
  page.on('pageerror', (e) => {
    if (warnings.length < 10) warnings.push(e.message.slice(0, 480))
  })
  await context.setOffline(true)
  if (words) await page.addInitScript(installInk)
  await page.addInitScript(installClock, { movie: !!movie, profile, pace, words })
  if (movie) await movie.setup(page)
  else
    await page.addInitScript(() => Object.defineProperty(window, 'AudioContext', { value: undefined }))
  await page.goto(url, { timeout: 20000, waitUntil: 'load' })
  await page
    .waitForFunction(
      () => {
        const boot = document.documentElement.dataset.boot
        return boot
          ? boot !== 'loading'
          : !!document.querySelector('main canvas') && window.ultraTour.pending()
      },
      undefined,
      { polling: 50, timeout: 10000 },
    )
    .catch(() => {
      throw new Error('没有检测到可运行的导出单页。' + (warnings[0] ?? ''))
    })
  const boot = await page.getAttribute('html', 'data-boot')
  if (boot && boot !== 'ready') throw new Error('打开玩家页面失败 · ' + boot)
  return page
}

/**
 * @brief 报告中只保留画面文件编号和摘要，二进制经 onImage 交给调用方。
 * @details 指定 shotScale 时，onImage 第三个参数为同一帧的整数倍大图。失败时返回有 error 和定位画面的报告。页面无法启动或文件摘要有误时抛出。
 */
export async function walk(
  browser,
  html,
  raw,
  {
    onImage = () => {},
    progress = () => {},
    movie,
    timings,
    capture,
    cadence,
    shotScale,
    words,
    proof,
  } = {},
) {
  if (
    cadence !== undefined &&
    (!timings ||
      !isCadence(cadence, 0) ||
      cadence.gapUs === cadence.boundaries ||
      cadence.gapUs === timings ||
      cadence.boundaries === timings)
  )
    throw Error('刷新采样需要独立的空列表')
  if (words && (movie || timings || capture)) throw new Error('文字核对需要独立于录像和性能采样')
  if (capture && (timings || movie)) throw new Error('峰值截图需要单独重演')
  if (timings !== undefined) {
    if (movie) throw new Error('请分两次运行录像与性能采样')
    if (!Array.isArray(timings) || timings.length) throw new Error('需要空的帧耗时列表')
  }
  const plan = readTour(raw)
  checkStills(shotScale, plan, timings || capture)
  const hash = digest(html)
  if (plan.sha256 && hash !== plan.sha256) throw new Error('玩家文件 SHA-256 与指定版本不符')
  const context = await browser.newContext({
    locale: plan.locale,
    viewport: { width: 1152, height: 900 },
    serviceWorkers: 'block',
    acceptDownloads: false,
  })
  const warnings = []
  try {
    const page = await prepare(
      context,
      html,
      plan.locale,
      movie,
      warnings,
      !!timings,
      !!cadence,
      !!words,
    )
    const initial = await page.evaluate(() => window.ultraTour.start())
    if (initial.language !== plan.locale)
      throw new Error('当前构建无法切换到 ' + plan.locale + '，实际 ' + initial.language)
    const result = {
      format: 'ultra.walk/1',
      title: plan.title,
      locale: plan.locale,
      html: hash,
      browser: browser.version(),
      frame: 0,
      state: initial,
      changes: [{ frame: 0, state: initial }],
      steps: [],
      shots: [],
    }
    for (const [index, step] of plan.steps.entries()) {
      const entry = { index: index + 1, from: result.frame + 1, step }
      try {
        movie?.begin?.(entry.index)
        await act(page, step, result, movie, plan.steps[index + 1], timings, capture, cadence, words)
        entry.error = warnings[0] ?? outcome(step, result.state)
      } catch (e) {
        entry.error = String(e.message ?? e).slice(0, 600)
      }
      entry.to = result.frame
      entry.state = result.state
      result.steps.push(entry)
      entry.error ??= proof?.check(entry, result.changes)
      if (step.shot || entry.error || proof?.captures(entry.index)) {
        const [original, large] =
          shotScale && step.shot && !entry.error
            ? await page.evaluate(
                (scale) => [window.ultraTour.snapshot(), window.ultraTour.snapshot(scale)],
                shotScale,
              )
            : [await page.evaluate(() => window.ultraTour.snapshot())]
        const raw = screenshot(original)
        const sha256 = digest(raw)
        entry.error ??= proof?.image(entry.index, sha256)
        if (step.shot || entry.error) {
          const file = String(result.shots.length + 1).padStart(3, '0') + '.png'
          const shot = {
            index: entry.index,
            frame: result.frame,
            file,
            sha256,
            title: step.shot ?? '停止位置',
            ...(step.note ? { note: step.note } : {}),
          }
          result.shots.push(shot)
          if (!entry.error) words?.mark(shot.frame, result.shots.length)
          await onImage(
            shot,
            raw,
            entry.error || large === undefined ? undefined : screenshot(large, shotScale),
          )
        }
      }
      if (entry.error)
        result.error = '第 ' + entry.index + ' 步 · 第 ' + result.frame + ' 帧 · ' + entry.error
      await progress(entry, result)
      if (result.error) break
    }
    if (movie && !result.error) await movie.finish(page, result)
    return result
  } finally {
    await context.close()
  }
}
