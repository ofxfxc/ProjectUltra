/** @file 发布程序明确选择的单文件插件。存档、翻译、地图和录像无法安装脚本。 */
import type { Plugin, Project } from '../engine/index.ts'
import type { Player } from './index.ts'
import { readPlugin } from './plugin-file.ts'

/** @brief 一份已获分发许可的独立脚本。name 仅用于显示，ids 可锁定试装时工厂返回的插件及顺序。 */
export interface PluginSource {
  name: string
  code: string
  ids?: readonly string[]
}

function source(value: PluginSource) {
  const { name, code, ids } = value
  if (typeof name !== 'string' || !/\.(m?js)$/i.test(name) || /[/\\\x00-\x1f]/.test(name))
    throw new TypeError('Invalid plugin filename')
  if (typeof code !== 'string' || !code.trim()) throw new TypeError(name + ' · empty module')
  if (
    ids !== undefined &&
    (!Array.isArray(ids) || !ids.length || ids.some((id) => typeof id !== 'string' || !id))
  )
    throw new TypeError(name + ' · invalid plugin list')
  return { name, code, ids }
}

/** @brief 选择文件后先读取 UTF-8 原文。不会执行脚本，也不存储文件系统句柄。 */
export async function readPluginSource(file: File): Promise<PluginSource> {
  const code = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(
    await file.arrayBuffer(),
  )
  return source({ name: file.name, code })
}

/**
 * @brief 将独立的可信模块写入专用数据节点。由构建器在入口脚本之前插入，导出时不求值。
 * @param files 模块按选择顺序加载，插件依赖由 Game 的安装器统一排序。
 * @return 不含可执行脚本的 HTML 片段，无文件时为空字符串。
 */
export function pluginTag(files: readonly PluginSource[]) {
  if (!files.length) return ''
  const encoded = JSON.stringify(files.map(source)).replaceAll('<', '\\u003c')
  return '<script type="application/json" id="ultra-plugins">' + encoded + '</script>'
}

/** @brief 解析可信发行版中的模块。在构造首个 Game 之前完成异步工厂，保留首帧和 game:start 事件。 */
async function withPlugins(project: Project, payload: string): Promise<Project> {
  const parsed: unknown = JSON.parse(payload)
  if (!Array.isArray(parsed) || !parsed.length) throw Error('Empty plugin list')
  const modules = parsed.map(source)
  const plugins: Plugin[] = [...(project.plugins ?? [])]
  const known = new Set(plugins.map((p) => p.id))
  const ids: string[] = []
  for (const { name, code, ids: expected } of modules) {
    try {
      const batch = await readPlugin(new Blob([code]))
      const actual = batch.map((p) => p.id)
      if (expected && (actual.length !== expected.length || actual.some((id, i) => id !== expected[i])))
        throw Error('Plugin IDs changed · ' + expected.join(', '))
      for (const id of actual) {
        if (typeof id !== 'string' || !id || known.has(id))
          throw Error('Invalid or duplicate id · ' + String(id))
        ids.push(id)
        known.add(id)
      }
      plugins.push(...batch)
    } catch (error) {
      throw Error(name + '\n' + String(error))
    }
  }
  // 用逻辑 ID 区分存档。同一插件改名、升级、调整导入顺序均不丢档。
  return { ...project, id: project.id + '+plugins' + JSON.stringify(ids.sort()), plugins }
}

function fail(error: unknown) {
  const lang = document.documentElement.lang.split('-')[0]
  const box = document.createElement('section')
  box.setAttribute('role', 'alert')
  box.style.cssText =
    'position:fixed;inset:0;background:#0b0f1d;color:#f4f6fc;overflow:auto;padding:10vh 7vw;font:16px/1.6 system-ui;text-align:left'
  const title = document.createElement('h1')
  title.textContent =
    lang === 'zh'
      ? '无法启动游戏'
      : lang === 'ja'
        ? 'ゲームを開始できません'
        : 'Could not start the game'
  const info = document.createElement('pre')
  info.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere;color:#ffcf7b'
  info.textContent = String(error instanceof Error ? error.message : error).slice(0, 3000)
  const hint = document.createElement('p')
  hint.textContent =
    lang === 'zh'
      ? '请把上面的信息交给作者，检查插件文件、版本和依赖后重新打包。'
      : lang === 'ja'
        ? '作者に上のメッセージを送ってください。プラグインと依存関係を確認し、再ビルドしてください。'
        : 'Send this message to the author. Check the plugin files, versions and dependencies, then rebuild.'
  box.append(title, info, hint)
  document.body.replaceChildren(box)
  document.documentElement.dataset.boot = 'failed'
}

/**
 * @brief 在可信的成品页面中执行打包时选择的模块，失败时清理播放器并展示原因。不得用于读取玩家提交的数据。
 * @param project 原始项目，对象本身不会改变。
 * @param create 建立播放器，尚不启动帧循环。
 * @param start 完成启动，绑定页面输入、存档和帧循环。
 */
export async function startPacked(
  project: Project,
  create: (content: Project) => Player,
  start: (player: Player) => void,
) {
  const root = document.documentElement
  root.dataset.boot = 'loading'
  let player: Player | undefined
  try {
    const tag = document.getElementById('ultra-plugins')
    const content = tag ? await withPlugins(project, tag.textContent ?? '') : project
    player = create(content)
    if (tag) {
      const { plugins, diagnostics } = player.game
      const missing = content.plugins!.filter((p) => !plugins.has(p.id))
      if (missing.length) {
        const causes = diagnostics.issues.filter((e) => e.code.startsWith('plugin-'))
        throw Error(
          missing.map((p) => p.id).join(', ') +
            '\n' +
            causes.map((e) => e.code + ' · ' + e.site + ' · ' + e.message).join('\n'),
        )
      }
    }
    start(player)
    root.dataset.boot = 'ready'
  } catch (error) {
    try {
      player?.dispose()
    } finally {
      fail(error)
    }
  }
}
