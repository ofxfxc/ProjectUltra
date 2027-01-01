/** @file 独立创作工具入口。可在 Node 和浏览器内预检可信项目，不会启动播放器。 */
import { checkCatalogs } from './catalogs.ts'
import { inspectRooms } from './rooms.ts'
import {
  Game,
  practiceCount,
  advanceTime,
  routeActivity,
  engineMessages,
  type Project,
  type Catalog,
  type MemberRef,
} from '../engine/index.ts'
export { transcript, type TranscriptEntry } from './transcript.ts'
export { checkCatalogs } from './catalogs.ts'

/** @brief 校验开关。不要求自定义宿主使用标准界面或提供所有语言。 */
export interface CheckOptions {
  /** @brief 项目需要完整覆盖的语言，首项为基准。省略时只检查翻译键能否找到。 */
  languages?: readonly string[]
  /** @brief 额外的主题、插件、网站语言包。 */
  catalogs?: Readonly<Record<string, Catalog>>
  /** @brief 用于识别过场 ID 的函数。不要在此启动播放。 */
  hasScene?: (id: string) => boolean
  /** @brief 可选声库查询。检查剧情分支、行内标签、各语言译文及复数形式，不播放声音。 */
  hasVoice?: (id: number) => boolean
  /** @brief 在每波用静止输入试跑的最长秒数，默认 0。只对可信的脚本运行。 */
  simulate?: number
  /** @brief 默认播放器的训练入口需要至少一个遭遇。多列与分页布局不限定三人。 */
  player?: boolean
}

/** @brief 汇总所有可定位的问题。脚本通过校验后仍需测试依赖玩家输入的条件分支。 */
export interface ProjectReport {
  valid: boolean
  issues: readonly string[]
  rooms: number
  encounters: number
  waves: number
  lines: number
  simulated: number
}

/**
 * @brief 发布前检查房间、剧情分支、队友引用、翻译、过场、波次和检查点。
 * @param project 包含所有引用的数据。会创建独立 Game 和 Encounter。
 * @param options 默认允许缺少翻译的语言通过项目备选词典显示。
 * @return 带有内容路径的诊断和覆盖数量。
 */
export function validateProject(project: Project, options: CheckOptions = {}): ProjectReport {
  const issues: string[] = []
  const report = { valid: false, issues, rooms: 0, encounters: 0, waves: 0, lines: 0, simulated: 0 }
  function check<T>(path: string, test: () => T) {
    try {
      return test()
    } catch (e) {
      issues.push(path + ' ' + (e instanceof Error ? e.message : String(e)))
    }
  }
  const seconds = options.simulate ?? 0
  if (!Number.isFinite(seconds) || seconds < 0) throw new RangeError('试跑秒数必须是非负有限数')
  if (
    !project ||
    typeof project !== 'object' ||
    !Array.isArray(project.rooms) ||
    !Array.isArray(project.heroes) ||
    !Array.isArray(project.items) ||
    !project.encounters ||
    typeof project.encounters !== 'object'
  ) {
    issues.push('project 缺少 rooms、heroes、items 或 encounters')
    return report
  }
  if (typeof project.id !== 'string' || !project.id.trim())
    issues.push('project.id 必须是稳定的非空字符串')
  if (project.migrations && !project.migrations.every((step) => typeof step === 'function'))
    issues.push('project.migrations 需要迁移函数')
  report.rooms = project.rooms.length
  report.encounters = Object.keys(project.encounters).length
  if (options.player && !report.encounters) issues.push('播放器需要至少一个遭遇')
  report.lines =
    check('rooms', () => inspectRooms(project, issues, options.hasScene, options.hasVoice)) ?? 0
  const game = check('project', () => new Game(project))
  if (game)
    check('checkpoint', () => {
      if (!game.restore(game.save())) issues.push('checkpoint 无法恢复初始进度')
    })
  check('catalogs', () => {
    const packs = {
      engine: engineMessages,
      ...options.catalogs,
      ...(project.locales ? { project: project.locales } : {}),
    }
    issues.push(...checkCatalogs(packs, project, [], options.hasVoice))
    if (options.languages?.length) {
      for (const [id, pack] of Object.entries(packs)) {
        // 引擎可使用主语言回退。仅对作者显式选择的语言包要求完整覆盖。
        if (id !== 'engine') issues.push(...checkCatalogs({ [id]: pack }, undefined, options.languages))
      }
    }
  })
  const member = (ref: MemberRef) =>
    typeof ref === 'string' ? project.heroes.findIndex((h) => h.id === ref) : ref
  const present = (i: number) => Number.isSafeInteger(i) && i >= 0 && i < project.heroes.length
  for (const [id, spec] of Object.entries(project.encounters)) {
    const path = 'encounters.' + id
    check(path, () => {
      if (!id.trim()) issues.push('encounters 中存在空 ID')
      report.waves += practiceCount(spec)
      if (spec.waveNames && spec.waveNames.length !== spec.waves.length)
        issues.push(path + '.waveNames 波次名称数量不匹配')
      spec.enemies.forEach((enemy, e) =>
        enemy.acts.forEach((act, i) => {
          const label = path + '.enemies[' + e + '].acts[' + i + ']'
          if (act.by !== undefined && !present(member(act.by)))
            issues.push(label + '.by 找不到队员 ' + act.by)
          if (act.helpers && act.helpers !== 'all') {
            for (const ref of act.helpers)
              if (!present(member(ref))) issues.push(label + '.helpers 找不到队友 ' + ref)
          }
        }),
      )
      if (!game) return
      const none = new Set<string>()
      for (let i = 0; i < practiceCount(spec); i++) {
        const position =
          i < spec.waves.length ? '.waves[' + i + ']' : '.scenarios[' + (i - spec.waves.length) + ']'
        check(path + position, () => {
          const host = new Game(project, undefined, undefined, { role: 'practice' })
          try {
            const battle = host.encounter(id)
            const arena = battle.rehearse(i)
            const limit = Math.min(seconds, arena.duration)
            for (let n = 0; n / 60 < limit && arena.remaining; n++) {
              const dt = Math.min(1 / 60, limit - n / 60)
              if (routeActivity(host.events, dt)) continue
              advanceTime(host.events, dt, 'practice')
              arena.update(dt, none)
            }
          } finally {
            host.dispose()
            for (const problem of host.diagnostics.issues)
              issues.push(
                [path + position, problem.owner, problem.code, problem.site, problem.message]
                  .filter(Boolean)
                  .join(' · '),
              )
          }
          if (seconds > 0 && !host.diagnostics.issues.length) report.simulated++
        })
      }
    })
  }
  game?.dispose()
  for (const problem of game?.diagnostics.issues ?? []) {
    issues.push([problem.owner, problem.code, problem.site, problem.message].filter(Boolean).join(' · '))
  }
  report.valid = issues.length === 0
  return report
}

/** @brief 供构建脚本直接调用。出错时一次报告所有可达问题。 */
export function assertProject(project: Project, options: CheckOptions = {}) {
  const result = validateProject(project, options)
  if (!result.valid) throw new RangeError(result.issues.join('\n'))
  return result
}
export { importAseprite } from './aseprite.ts'
export { transferWave, type TransferOptions, type WaveTransfer } from './transfer.ts'
export { reviewWave, type WaveReview, type ReviewOptions } from './review.ts'
export {
  exportTranslation,
  readTranslation,
  TranslationIssue,
  type TranslationFile,
} from './translation.ts'
export { encodeQoi, decodeQoi, type Raster } from './qoi.ts'
export {
  createSpriteAsset,
  readSpriteAsset,
  reviseSprite,
  spriteLimits,
  spritePixels,
  type SpriteAsset,
} from './art.ts'
export {
  readArtBook,
  copyBinding,
  artLimits,
  artBytes,
  type ArtSource,
  type ArtBinding,
  type ArtBook,
} from './cast.ts'
export { routeLimits, type ArtRoute, type ArtOutput } from './routes.ts'
export { decodePng, encodePng } from './png/index.ts'

export { assertInput, inputObject, inputChoice, inputInteger } from './fields.ts'
