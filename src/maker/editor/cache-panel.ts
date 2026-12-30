/** @file 暂存异常不打断输入或试玩。导出本页和原文时使用不同的文件名。 */
import { draftText } from '../files.ts'
import { button, el, setText } from './dom.ts'
import { send } from './download.ts'
import { cacheKey } from './draft-cache.ts'
import type { Session } from './state.ts'

/** @brief 每次刷新都会取消先前的替换确认，避免旧按钮误写另一个版本。 */
export function cacheStatus(s: Session) {
  const issue = s.temporary ? undefined : s.cache.issue
  const where = el('cache')
  where.parentElement!.classList.toggle('warning', !!issue)
  const key = issue
    ? issue.kind === 'unavailable'
      ? 'noSave'
      : (`cache.${issue.kind}` as const)
    : s.temporary
      ? 'copy.temp'
      : 'saveOk'
  setText(where, s.tr(key))
  el('cache-rescue').hidden = !issue
  const confirm = el('cache-choice')
  confirm.hidden = true
  button('cache-yes').onclick = null
  if (!issue) return
  const conflict = 'raw' in issue
  const raw = button('cache-raw'),
    ask = button('cache-ask'),
    retry = button('cache-retry')
  raw.hidden = !conflict || issue.raw === null
  ask.hidden = !conflict
  retry.hidden = conflict
  ask.onclick = () => {
    ask.hidden = true
    confirm.hidden = false
    button('cache-no').focus()
  }
  button('cache-no').onclick = () => {
    confirm.hidden = true
    ask.hidden = false
    ask.focus()
  }
  button('cache-yes').onclick = () => {
    s.persist(issue)
    cacheStatus(s)
  }
  retry.onclick = () => {
    s.persist()
    cacheStatus(s)
  }
}

export function cacheActions(s: Session) {
  button('cache-current').onclick = () =>
    send(s.draft.id + '.json', draftText(s.draft), 'application/json')
  button('cache-raw').onclick = () => {
    const old = s.cache.issue
    if (old && 'raw' in old && old.raw !== null)
      send('ProjectUltra-recovery.json', old.raw, 'application/json')
  }
  window.addEventListener('storage', (event) => {
    if (event.key !== null && event.key !== cacheKey) return
    s.cache.inspect()
    cacheStatus(s)
  })
}
