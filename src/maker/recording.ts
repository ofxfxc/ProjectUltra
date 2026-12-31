/** @file 仅供作者使用的弹幕试跑记录。可独立导出给 project-ultra/author 或 WaveRun 校验。 */
import { transferWave } from '../author/transfer.ts'
import { readTrainingBonus, trainingSource, trainingBonus, type TrainingBonus } from './practice-team.ts'
import { reviewWave } from '../author/review.ts'
import type { Contact, WaveTape } from '../engine/index.ts'
import { readChart } from '../chart/read.ts'
import type { Draft, Score } from './project/draft.ts'
import { makeGame } from './project/game.ts'

/** @brief 使用固定字段顺序，保证修改文本、切换界面语言或重新导出后仍能找回同一张谱。 */
export function notation(w: Score) {
  return signature(w, false)
}
function signature(w: Score, portable: boolean) {
  const base: unknown[] = [w.mode, w.beat, w.speed, w.damage, w.tilt, ...w.columns]
  if (w.chart) {
    const data = readChart(w.chart)
    delete data.credit
    // 只保留会影响物理和触发顺序的数据。轨道改名不作废录像，也不把作者备注写进按键文件。
    for (const row of data.cues) {
      row.title = ''
      if (row.kind === 'fire') delete row.image
      // 外来弹谱通常断开剧本开关。独立试躲不读写剧情，跨作品只允许忽略这项连线。
      if (portable && row.kind === 'mark') delete row.send
    }
    base.push(data)
  }
  return JSON.stringify(base)
}

/** @brief 接触对应的输入帧，1 代表第一次 step 刚刚结束。 */
export type Cue = Pick<Contact, 'id' | 'kind'> & { frame: number; cell?: number; cue?: string }

/** @brief 从实发弹读取发射格。净化后生成的拾取物继承来源，与当前拍号和实际发射总数无关。 */
function locate(trace: string | undefined) {
  const cell = /^score\/([0-7])\/([0-7])$/.exec(trace ?? '')
  return cell ? Number(cell[1]) + 8 * Number(cell[2]) : undefined
}

/** @brief 校验过的真实试跑。短片段和受击片段可用来分段练习，不得标为无伤。 */
export interface Take {
  readonly tape: WaveTape
  readonly bonus: TrainingBonus
  /** @brief 本地加成不同时保留来源的已核实计数，供试跑页对照。 */
  readonly original?: { hits: number; grazes: number; frames: number; tp: number }
  readonly score: string
  readonly cues: readonly Cue[]
  readonly status: 'clip' | 'clear' | 'hit'
}

export const recordingLimit = 384 * 1024

/** @brief 导入原生 ultra.wave/1 的扩展字段仅用于识别图样。得分、接触位置与完成状态在本地重算。 */
export function inspectTake(draft: Draft, index: number, input: unknown) {
  const shared = input as {
    format?: unknown
    notation?: unknown
    frames?: unknown
    runs?: unknown
    result?: unknown
    bonus?: unknown
  } | null
  const portable = shared?.format === 'ultra.route/1'
  if (portable) {
    const wave = draft.waves[index]
    if (!wave || typeof shared.notation !== 'string') return 'record.invalid' as const
    if (signature(wave, true) !== shared.notation) return 'record.changed' as const
    // 只重新绑定练习位置。把按键、帧数和摘要原样交给 readTape 和本地物理场。
    input = {
      format: 'ultra.wave/1',
      project: draft.id,
      encounter: 'dusk',
      wave: index,
      frames: shared.frames,
      runs: shared.runs,
      result: shared.result,
    }
  }
  const src = input as Partial<WaveTape> & { notation?: unknown }
  if (!src || src.format !== 'ultra.wave/1' || !Number.isSafeInteger(src.frames) || src.frames! > 3600)
    return 'record.invalid' as const
  if (src.project !== draft.id || src.encounter !== 'dusk' || src.wave !== index || !draft.waves[index])
    return 'record.foreign' as const
  const wave = draft.waves[index]
  const cap = wave.chart ? Math.max(1024, Math.ceil(wave.chart.duration * 0.06)) : 1024
  if (src.frames! > cap) return 'record.invalid' as const
  const score = notation(wave)
  if (src.notation !== undefined && src.notation !== score) return 'record.changed' as const
  const cues: Cue[] = []
  try {
    const project = makeGame(draft)
    const bonus = trainingBonus(draft)
    let original: Take['original']
    if (portable) {
      const origin = readTrainingBonus(shared.bonus)
      if (origin.some((v, i) => v !== bonus[i])) {
        const retake = transferWave(trainingSource(project, origin), input, project, {
          idleFrames: Math.max(0, cap - src.frames!),
        })
        if (!retake.tape) return 'record.drift' as const
        input = retake.tape
        const { hits, grazes, tp } = retake.source.actual
        original = { hits, grazes, tp, frames: retake.source.tape.frames }
      }
    }
    const review = reviewWave(project, input, {
      onContact(frame, { id, kind, trace }) {
        const cue = trace?.startsWith('chart/') ? trace.slice(6) : undefined
        cues.push({
          frame,
          id,
          kind,
          cell: locate(trace),
          ...(cue && wave.chart?.cues.some((row) => row.id === cue) ? { cue } : {}),
        })
      },
    })
    if (!review.verified) return 'record.drift' as const
    const take: Take = {
      tape: review.tape,
      bonus,
      ...(original ? { original } : {}),
      score,
      cues,
      status: !review.complete ? 'clip' : review.actual.hits ? 'hit' : 'clear',
    }
    return take
  } catch {
    return 'record.invalid' as const
  }
}

/** @brief 仅导出清理后的按键文件和图样信息，不含脚本、台词或存档。 */
export function recordingFile(take: Take) {
  return JSON.stringify({ ...take.tape, notation: take.score }) + '\n'
}

/** @brief 供其他作品的同一张谱复核。去掉原作编号和原波次，仍需逐帧跑完且摘要吻合。 */
export function routeFile(wave: Score, take: Take) {
  if (notation(wave) !== take.score) throw new RangeError('record.changed')
  const { frames, runs, result } = take.tape
  return (
    JSON.stringify({
      format: 'ultra.route/1',
      notation: signature(wave, true),
      bonus: take.bonus,
      frames,
      runs,
      result,
    }) + '\n'
  )
}

const address = (id: string, index: number, key: string, bonus: TrainingBonus) =>
  JSON.stringify([id, index, key, bonus])

/** @brief 只在当前窗口中保留最近 24 份。练习加成、图样、项目和波次编号都相同才提供回放。 */
export class Takes {
  private readonly entries = new Map<string, Take>()
  get(d: Draft, index: number) {
    return this.entries.get(address(d.id, index, notation(d.waves[index]), trainingBonus(d)))
  }
  keep(take: Take) {
    const { tape, score } = take
    const key = address(tape.project, tape.wave, score, take.bonus)
    this.entries.delete(key)
    this.entries.set(key, take)
    if (this.entries.size > 24) this.entries.delete(this.entries.keys().next().value!)
  }
  remove(d: Draft, index: number) {
    this.entries.delete(address(d.id, index, notation(d.waves[index]), trainingBonus(d)))
  }
}
