/** @file 显式录制、导出和复查练习波次。文件中没有键盘文本、存档或脚本。 */
import { downloadJSON, readJSON } from './files.ts'
import { scrubber } from './scrub.ts'
import { WaveRun, type WaveTape } from '../engine/index.ts'
import type { Player } from '../player/index.ts'

function statusOf(run: WaveRun | undefined, active: boolean) {
  if (!run) return 'idle'
  const verified = run.verified
  if (verified !== undefined) return verified ? 'match' : 'drift'
  if (!active || run.done) return 'ready'
  return run.replaying ? 'playing' : 'recording'
}

/** @brief 保留最近一次练习的输入，支持导出中途截取的片段。 */
export function replayTools(
  p: Player,
  selected: () => [string, number],
  launch: (run: WaveRun) => void,
  toast: (line: string) => void,
  demos: readonly Pick<WaveTape, 'project' | 'encounter' | 'wave'>[] = [],
) {
  const get = (name: string) => document.getElementById('tape-' + name) as HTMLButtonElement
  const panel = document.getElementById('tape-panel') as HTMLDetailsElement
  const demo = get('demo'),
    recall = get('recall'),
    record = get('record'),
    replay = get('replay'),
    save = get('save'),
    load = get('load')
  const status = document.getElementById('tape-state')!
  const file = document.getElementById('tape-file') as HTMLInputElement
  const tr = p.i18n
  let previous: WaveTape | undefined,
    current: WaveRun | undefined,
    prior = '',
    revision = -1
  p.signal.addEventListener('abort', () => current?.dispose(), { once: true })
  const seek = scrubber(
    p,
    (run) => {
      current?.dispose()
      current = run
    },
    toast,
  )
  function findDemo() {
    const [id, index] = selected()
    return demos.find((t) => t.project === p.project.id && t.encounter === id && t.wave === index)
  }
  function begin(run: WaveRun) {
    if (current?.frames && !current.replaying) previous = current.tape()
    try {
      launch(run)
    } catch (error) {
      run.dispose()
      throw error
    }
    current?.dispose()
    current = run
    prior = ''
    // 新回放在点击后即可操作。同步替换旧范围，避免新输入落在旧片段的末帧。
    refresh()
  }
  function play(data: unknown) {
    begin(WaveRun.replay(p.project, data, 0, p.extensions.snapshot()))
  }
  demo.onclick = () => {
    const data = findDemo()
    if (!data) return
    try {
      play(data)
      panel.open = true
    } catch {
      toast(tr.t('tape.invalid'))
    }
  }
  recall.onclick = () => {
    if (previous) play(previous)
  }
  record.onclick = () => begin(new WaveRun(p.project, ...selected(), p.extensions.snapshot()))
  replay.onclick = () => {
    if (current?.frames || current?.replaying) play(current.tape())
  }
  save.onclick = () => {
    const tape = current?.tape()
    if (!tape) return
    downloadJSON('wave-' + tape.encounter + '-' + (tape.wave + 1) + '-' + tape.frames, tape)
  }
  let resume = false
  load.onclick = () => {
    resume = !p.paused
    p.pause(true)
    file.value = ''
    file.click()
  }
  file.oncancel = () => {
    if (resume) p.pause(false)
  }
  file.onchange = async () => {
    try {
      play(await readJSON(file.files?.[0]))
    } catch {
      if (resume) p.pause(false)
      toast(tr.t('tape.invalid'))
    }
  }
  function refresh() {
    demo.toggleAttribute('hidden', !findDemo())
    recall.toggleAttribute('hidden', !previous)
    const target = seek(current)
    const run = current
    const frames = run?.frames ?? 0
    const disabled = !run || (!frames && !run.replaying)
    save.toggleAttribute('disabled', disabled)
    replay.toggleAttribute('disabled', disabled)
    const active = p.mode === 'practice' && p.waveRun === run
    const key = target !== undefined ? 'seeking' : statusOf(run, active)
    const count =
      target !== undefined ? String(target) : run?.total ? frames + ' / ' + run.total : String(frames)
    const tag = key + ' ' + count
    if (prior === tag && revision === tr.version) return
    prior = tag
    revision = tr.version
    status.dataset.result = key
    status.textContent = tr.t('tape.' + key, { count })
  }
  return refresh
}
