/** @file 只在整条路线成功后提供同帧大图。文件名始终来自验收程序，不使用作品里的文字。 */
import { mkdir, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

/** @brief 缺省关闭。禁止小数、指数、前导零及超出内存预算的倍数。 */
export function parseShotScale(value) {
  if (value === undefined) return
  if (typeof value !== 'string' || !/^[234]$/.test(value)) throw Error('--shot-scale 需要 2、3 或 4')
  return Number(value)
}

/** @brief CLI 和程序接口共用。先检查参数，再新建目录或启动编码器。 */
export function checkStills(scale, plan, sampling) {
  if (scale === undefined) return
  if (!Number.isInteger(scale) || scale < 2 || scale > 4) throw Error('--shot-scale 需要 2、3 或 4')
  if (sampling) throw Error('请分两次运行大图导出与性能采样')
  if (!plan.steps.some((s) => s.shot)) throw Error('请先在路线上标记截图')
}

/** @brief 大图逐张落盘。失败时仍由原报告保存正常尺寸的停止位置。 */
export function makeStills(dir, scale) {
  if (scale === undefined) return
  const name = 'stills-' + scale + 'x'
  const pending = join(dir, '.stills')
  const shots = []
  let created = false
  return {
    async put(shot, bytes, sha256) {
      if (!created) {
        await mkdir(pending, { mode: 0o700 })
        created = true
      }
      const { index, frame, file } = shot
      await writeFile(join(pending, file), bytes, { flag: 'wx', mode: 0o600 })
      shots.push({
        index,
        frame,
        source: 'screens/' + file,
        sourceSha256: shot.sha256,
        file: name + '/' + file,
        sha256,
      })
    },
    async publish(run, inventory, add) {
      if (run.error) return
      if (!shots.length || shots.length !== run.shots.length) throw Error('大图数与标记数不符')
      const data = {
        format: 'ultra.stills/1',
        html: run.html,
        locale: run.locale,
        scale,
        width: 768 * scale,
        height: 432 * scale,
        shots,
      }
      await rename(pending, join(dir, name))
      created = false
      for (const s of shots) inventory.push(s.sha256 + '  ' + s.file)
      await add('stills.json', JSON.stringify(data, null, 2) + '\n')
    },
    async dispose() {
      if (created) await rm(pending, { recursive: true, force: true })
    },
  }
}
