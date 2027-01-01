/** @file 先在第二个临时窗口复现，成功后才切换。失败和取消不替换原路线。 */
import { Booth, type GameFile } from './booth.ts'
import type { Tour } from '../plan.ts'
import { Session } from './session.ts'
import { dialog, el, btn, selector, notice, position, modes } from './view.ts'
import { t } from './locale.ts'

/** @brief 返回从一开始的末步，0 表示取消。 */
export function chooseStop(plan: Tour, initial?: number) {
  const select = selector('until')
  select.replaceChildren(
    new Option(t('complete') + ' · ' + plan.steps.length, String(plan.steps.length)),
  )
  for (const [i, s] of plan.steps.entries()) {
    if ((s.shot || s.chapter) && i + 1 < plan.steps.length)
      select.add(new Option('#' + (i + 1) + '　' + (s.shot || s.chapter), String(i + 1)))
  }
  if (initial) select.value = String(initial)
  const box = dialog('review')
  el('heading').textContent = plan.title
  return new Promise<number>((ok) => {
    let stop = 0
    btn('confirm').onclick = () => {
      stop = Number(select.value)
      box.close()
    }
    btn('dismiss').onclick = () => box.close()
    box.addEventListener('close', () => ok(stop), { once: true })
    box.showModal()
  })
}

export async function prepare(file: GameFile, language: string, plan?: Tour, stop = 0) {
  if (plan?.sha256 && plan.sha256 !== file.sha256) throw Error('mismatch')
  const booth = new Booth(),
    work = dialog('work')
  const task = new AbortController()
  const cancel = () => {
    task.abort()
    booth.close()
  }
  btn('abort').onclick = cancel
  work.oncancel = (e) => {
    e.preventDefault()
    cancel()
  }
  el('preview').replaceChildren()
  const job = el('job')
  job.textContent = t('waiting')
  const bar = el<HTMLProgressElement>('progress')
  bar.removeAttribute('value')
  const host = document.createElement('div')
  el('screen').append(host)
  work.showModal()
  try {
    const { title, result, allowed } = await booth.open(host, file, language, file.name)
    const scene: Session = new Session(booth, file, result, {
      update: () => position(scene),
      fault: (e) => {
        modes(scene)
        notice(e)
      },
    })
    scene.allowed = allowed
    if (plan) {
      bar.max = stop
      bar.value = 0
      let count = 0
      const restore = (n: number) => {
        bar.value = n
        job.textContent = t('proving') + '　' + n + ' / ' + stop
        if (count === scene.shots.length) return
        const img = new Image()
        img.alt = scene.shots.at(-1)!.shot
        img.src = scene.shots.at(-1)!.png
        el('preview').replaceChildren(img)
        count = scene.shots.length
      }
      restore(0)
      await scene.replay(plan, stop, restore, task.signal)
    }
    await scene.picture()
    if (task.signal.aborted) throw Error('cancelled')
    return { scene, title, host }
  } catch (e) {
    booth.close()
    host.remove()
    if (task.signal.aborted) throw Error('cancelled')
    throw e
  } finally {
    work.close()
    el('preview').replaceChildren()
    btn('abort').onclick = null
    work.oncancel = null
  }
}
