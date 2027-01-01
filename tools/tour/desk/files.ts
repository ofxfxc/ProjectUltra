/** @file 下载作者选择的输入和画面，不把玩家可执行文件、存档或浏览器信息放进相册。 */
import { strToU8, zipSync, type Zippable } from 'fflate'
import { type Tour, readTour } from '../plan.ts'
import { album, tables, type Walk } from '../report.ts'
import type { Session } from './session.ts'

declare const __ALBUM__: string

export const json = (s: unknown) => JSON.stringify(s, null, 2) + '\n'
/** @brief 从用户选择的输入文件中读出路线，只接受不含脚本的数据。 */
export async function routeFile(file: File) {
  if (file.size > 4 * 1024 ** 2) throw Error('route')
  return readTour(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())))
}

/** @brief 生成静态相册。与命令行共用路线、实际输入表和状态转换表。 */
export async function albumZip(s: Session, plan: Tour, locale: string, style = __ALBUM__) {
  const { title, sha256: html } = plan
  if (html !== s.file.sha256 || plan.locale !== s.locale || !html) throw Error('mismatch')
  const files: Zippable = {}
  const sums: string[] = []
  async function add(key: string, content: string | Uint8Array<ArrayBuffer>) {
    const bytes = typeof content === 'string' ? new Uint8Array(strToU8(content)) : content
    files[key] = [bytes, { level: key.endsWith('.png') ? 0 : 6 }]
    const digest = await crypto.subtle.digest('SHA-256', bytes)
    const hash = [...new Uint8Array(digest)].map((k) => k.toString(16).padStart(2, '0')).join('')
    sums.push(hash + '  ' + key)
    return hash
  }
  const changes = s.changes
  let at = 1,
    read = 0
  const steps = plan.steps.map((step, i) => {
    const from = at
    at += step.frames ?? 1
    while (changes[read + 1]?.frame < at) read++
    return { index: i + 1, from, to: at - 1, step, state: changes[read].state }
  })
  if (at - 1 !== s.current.frame) throw Error('frame')
  const report: Walk = {
    format: 'ultra.walk/1',
    title,
    html,
    locale: plan.locale,
    ...s.current,
    changes,
    steps,
    shots: [],
  }
  for (const { index, frame, shot, note, png } of s.shots) {
    const file = String(report.shots.length + 1).padStart(3, '0') + '.png'
    if (steps[index]?.to !== frame || steps[index].step.shot !== shot) throw Error('shot')
    const bytes = Uint8Array.from(atob(png.slice(22)), (c) => c.charCodeAt(0))
    const sha256 = await add('screens/' + file, bytes)
    report.shots.push({ index: index + 1, frame, title: shot, file, sha256, note })
  }
  const { index, events } = tables(report)
  await add('route.json', json(plan))
  await add('walk.json', json(report))
  await add('steps.csv', index)
  await add('changes.csv', events)
  await add('index.html', album(report, style, locale))
  files.SHA256SUMS = strToU8(sums.sort().join('\n') + '\n')
  return zipSync(files, { mtime: new Date(2000, 0, 1) })
}

/** @brief 只下载内存中的选定内容。延迟回收 URL，给异步下载留出时间。 */
export function save(name: string, content: string | Uint8Array, type: string) {
  const a = document.createElement('a')
  const blob = new Blob([typeof content === 'string' ? content : new Uint8Array(content)], { type })
  const url = URL.createObjectURL(blob)
  a.download = name
  a.href = url
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
