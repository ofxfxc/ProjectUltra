/** @file 录制页和工具包共用的文件选择。只读取命令行明示的文件，不扫描同目录内容。 */
import { readFile, stat } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { readTour } from './plan.ts'

const sample = ['01-canopy', '02-frost', '03-scissors', '04-vow', '05-nightshift']
export const attachmentOptions = {
  html: { type: 'string' },
  route: { type: 'string', multiple: true, default: [] },
  stitch: { type: 'boolean' },
}

async function load(path, max) {
  const file = await stat(path)
  if (!file.isFile() || !file.size || file.size > max) throw Error('文件类型或大小不符合要求 ' + path)
  const data = await readFile(path)
  if (!data.length || data.length > max) throw Error('读取时文件大小有变 ' + path)
  return data
}

/** @brief 校验路线与网页原始字节的对应关系。没有外部摘要的自制路线会绑定到本次指定的网页。 */
export function lockRoutes(game, routes) {
  if (routes.length > 24) throw Error('一组最多选择 24 条路线')
  if (!game) {
    if (routes.length) throw Error('含路线的录制页需要同一份玩家 HTML')
    return []
  }
  if (!game.length || game.length > 64 * 1024 ** 2) throw Error('玩家 HTML 最大 64 MiB')
  const version = createHash('sha256').update(game).digest('hex')
  return routes.map((raw) => {
    const route = readTour(raw)
    if (route.sha256 && route.sha256 !== version) throw Error('路线与玩家文件的 SHA-256 不符')
    return { ...route, sha256: version }
  })
}

/** @brief --stitch 仅取仓库内五份示范输入，实际玩家 HTML 仍需明确选择。 */
export async function attachments({ html, route = [], stitch = false }) {
  if (stitch && route.length) throw Error('请选择 --stitch 或逐条使用 --route')
  const paths = stitch
    ? sample.map((id) => new URL('../../docs/tours/' + id + '.json', import.meta.url))
    : route
  if (paths.length > 24) throw Error('一组最多选择 24 条路线')
  if (paths.length && !html) throw Error('请指定对应的玩家 HTML')
  const game = html === undefined ? undefined : await load(html, 64 * 1024 ** 2)
  const routes = []
  for (const path of paths) {
    const raw = await load(path, 4 * 1024 ** 2)
    routes.push(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(raw)))
  }
  return { game, routes: lockRoutes(game, routes) }
}
