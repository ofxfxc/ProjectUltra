/** @file 生成可单独使用的录制器与发行准备页。归档白名单不收录本机笔记和工作目录。 */
import { readFile } from 'node:fs/promises'
import { recorder } from '../tour/desk.mjs'
import { lockRoutes } from '../tour/attachments.mjs'
import { gameFile } from '../tour/desk/booth.ts'
import { launchGuide } from '../launch/build.mjs'
import { pack } from '../creator/archive.mjs'
import { readKit, audit } from '../creator/verify.mjs'
import { home, routePath } from './home.mjs'

/** @brief 默认只含空白工具，附带游戏时额外保留可单独使用的原玩家文件与同一版本的输入。 */
export async function companions(version, options = {}) {
  if (!/^\d+\.\d+\.\d+(?:[-+][A-Za-z\d.-]+)?$/.test(version)) throw Error('工具包版本格式不明确')
  const { game } = options
  const routes = lockRoutes(game, options.routes ?? [])
  if (game) {
    try {
      await gameFile(new File([game], 'Game.html'))
    } catch {
      throw Error('请选择一幕剧场导出的玩家 HTML')
    }
  }
  const files = new Map()
  const set = (file, raw) => files.set(file, Buffer.from(raw))
  const [index, blank, planner, license, fflate, demo] = await Promise.all([
    home(version, game, routes),
    recorder(),
    launchGuide(),
    readFile(new URL('../../LICENSE', import.meta.url)),
    readFile(new URL('../../node_modules/fflate/LICENSE', import.meta.url)),
    game ? recorder({ game, routes }) : null,
  ])
  set('index.html', index)
  set('Recorder.html', blank)
  set('Planner.html', planner)
  set('LICENSE.txt', license)
  set('fflate.txt', fflate)
  if (demo) {
    set('Game.html', game)
    set('Demo.html', demo)
    routes.forEach((route, i) => set(routePath(i), JSON.stringify(route, null, 2) + '\n'))
  }
  const name = 'Tools-' + version
  const bytes = pack(files, name)
  const checked = readKit(bytes, name)
  audit(checked, [])
  return { bytes, files: checked }
}
