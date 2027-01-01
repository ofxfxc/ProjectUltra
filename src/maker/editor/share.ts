/** @file 文件只在浏览器本地读取和生成。对 HTML 只提取数据，不把输入提供的脚本放进 DOM。 */
import { openingForm } from './opening.ts'
import { imprintForm } from './imprint.ts'
import { reviewPackage } from '../publish/review.ts'
import { webPackage } from '../publish/web.ts'
import { openSupplies } from './supplies/panel.ts'
import { battleTitle } from '../project/lineups.ts'
import { district, nameOfRoom } from '../project/atlas.ts'
import { homeId } from '../project/route.ts'
import { openSpeech } from './speech/panel.ts'
import { members, isPersonalLook } from '../project/members.ts'
import { dropDraft } from './drop.ts'
import { attachments } from './modules.ts'
import { lookFile, lookModule, importLook } from '../look-files.ts'
import { shelf, type Example } from '../examples/shelf.ts'
import { fresh } from '../defaults.ts'
import { draftText, gameArchive, gamePage, importFile, issue, readSource, type Kit } from '../files.ts'
import { jumpChart } from './chart/panel.ts'
import { button, el, input, setText } from './dom.ts'
import type { Session } from './state.ts'
import type { Label } from './labels.ts'
import { send } from './download.ts'

/** @brief 打开失败时保留当前进度。不完整的剧本仍可保存草稿。 */
export function files(s: Session, kit: Kit, settle: () => void) {
  const dialog = el<HTMLDialogElement>('share-dialog')
  const picker = input('file')
  let generation = 0
  const wait = el('release-wait')
  const opening = openingForm(s, dialog, refresh)
  const imprint = imprintForm(s, refresh, opening.render)
  const modules = attachments(s, refresh)
  let pending = 0
  let notice = 0
  let lifetime: AbortController | undefined
  function dismiss() {
    clearTimeout(notice)
    lifetime?.abort()
    el('note').hidden = true
  }
  // 状态提示只跟随发起的操作。切换编辑内容时释放提示，禁止遮住底部试跑控件。
  const toast = (key: Label) => {
    dismiss()
    const output = el('note')
    output.hidden = false
    setText(output, s.tr(key))
    lifetime = new AbortController()
    for (const event of ['pointerdown', 'keydown', 'input'])
      document.addEventListener(event, dismiss, { signal: lifetime.signal, capture: true })
    notice = window.setTimeout(dismiss, 4000)
  }
  function refresh() {
    generation++
    wait.hidden = true
    const d = s.draft,
      t = s.tr
    input('multi').checked = d.multilingual
    setText(el('explain'), t(d.multilingual ? 'all' : 'one'))
    const why = issue(d)
    el('invalid').hidden = !why
    const repair = button('talk-fix')
    repair.hidden = true
    repair.onclick = null
    if (why) {
      const cue = why.cue
      setText(repair, t(cue ? 'chart.fix' : 'talk.fix'))
      if (why.supply) {
        repair.hidden = false
        setText(repair, t('goods.title'))
        repair.onclick = () => {
          dialog.close()
          openSupplies(s, why.supply, why.locale)
        }
      }
      if (cue) {
        repair.hidden = false
        repair.onclick = () => {
          dialog.close()
          jumpChart(s, cue.wave, cue.id, 'image')
        }
      }
      if (why.line !== undefined && why.piece !== undefined) {
        const key = why.room ?? homeId
        const p = district(d, key)?.pieces?.[why.piece]
        const line = why.line
        if (p) {
          repair.hidden = false
          repair.onclick = () => {
            dialog.close()
            s.pane = 'map'
            if (s.focusRoom(key, p.id))
              openSpeech(s, { line, locale: why.locale, answer: why.answer, track: why.track })
          }
        }
      }
      const cast = members(d)
      const i = cue ? -1 : cast.findIndex((a) => a.key === why.foe)
      const prefix = i < 0 ? '' : i + 1 + ' · ' + (cast[i].role.lines[why.locale].moth || '—') + ' · '
      setText(
        el('invalid'),
        why.locale +
          ' · ' +
          (why.battle ? battleTitle(d, why.battle, why.locale) + ' · ' : '') +
          (why.room ? nameOfRoom(d, why.room, why.locale) + ' · ' : '') +
          (why.piece === undefined ? '' : t('piece.text') + ' ' + (why.piece + 1) + ' · ') +
          (why.line === undefined ? '' : t('speech.row') + ' ' + (why.line + 1) + ' · ') +
          (why.track === undefined ? '' : t('reel.track') + ' ' + (why.track + 1) + ' · ') +
          (why.answer === undefined ? '' : t('speech.option') + ' ' + (why.answer + 1) + ' · ') +
          (why.supply ? why.supply + ' · ' : '') +
          prefix +
          (why.actIndex === undefined ? '' : why.actIndex + 1 + ' · ') +
          (cue ? t('pattern') + ' ' + (cue.wave + 1) + ' / ' + cue.id + ' · ' : '') +
          (!cue && why.line === undefined ? t(why.key) + ' · ' : '') +
          t(why.reason),
      )
    }
    const validProfile = imprint.valid() && opening.valid()
    for (const node of dialog.querySelectorAll<HTMLButtonElement>('[data-download]')) {
      node.disabled = !validProfile || (node.dataset.download !== 'json' && (!!why || modules.busy))
    }
  }
  const lookPicker = input('look-file')
  const subject = () => (s.individual() || s.moveLook() ? s.foe : undefined)
  const lookBase = () =>
    s.draft.id +
    '-look' +
    (subject() ? '-' + subject() : '') +
    (s.moveLook() ? '-rule-' + s.sample.lookRule : '')
  const issueBox = el('look-issue')
  button('look-import').onclick = () => {
    settle()
    issueBox.hidden = true
    lookPicker.click()
  }
  lookPicker.onchange = async () => {
    const file = lookPicker.files?.[0]
    lookPicker.value = ''
    if (!file) return
    issueBox.hidden = true
    const original = s.draft
    const owner = subject(),
      rule = s.moveLook()?.id
    const request = ++pending
    try {
      if (file.size > 32768) throw Error('look.size')
      const look = importLook(await file.text())
      if (request !== pending) return
      if (s.draft !== original || owner !== subject() || rule !== s.moveLook()?.id) {
        toast('lookChanged')
        return
      }
      if (owner && !rule) {
        for (const part of Object.keys(look))
          if (!isPersonalLook(part)) Reflect.deleteProperty(look, part)
        if (!Object.keys(look).length) {
          setText(issueBox, s.tr('scope.empty'))
          issueBox.hidden = false
          return
        }
      }
      s.edit((d) => s.setLook(d, look))
      toast('lookRead')
    } catch (error) {
      if (request !== pending || s.draft !== original) return
      const which =
        error instanceof Error && /^look\b/.test(error.message) ? ' · ' + error.message.slice(0, 80) : ''
      setText(issueBox, s.tr('lookBad') + which)
      issueBox.hidden = false
    }
  }
  button('look-export').onclick = () => {
    const look = s.look()
    if (look) send(lookBase() + '.json', lookFile(look), 'application/json;charset=utf-8')
  }
  button('look-plugin').onclick = () => {
    const look = s.look()
    if (look)
      send(
        lookBase() + '.mjs',
        lookModule({ id: s.draft.id, look }, subject(), s.moveLook()?.id),
        'text/javascript;charset=utf-8',
      )
  }
  // 附件跟随各自的草稿。切换时仅交换引用，创作页不执行作者的 JS。
  const bundles = new WeakMap<Session['history'], typeof modules.files>()
  function swap(item?: Example) {
    settle()
    pending++
    dismiss()
    const old = s.example
    bundles.set(s.history, [...modules.files])
    s.swap(item)
    modules.reset(bundles.get(s.history))
    button(item ? 'sample-back' : old!.id + '-open').focus()
  }
  for (const item of shelf) button(item.id + '-open').onclick = () => swap(item)
  button('sample-back').onclick = () => swap()
  button('sample-reset').onclick = () => {
    if (!s.example) return
    pending++
    modules.reset()
    s.replace(s.example.create(s.draft.locale))
  }
  button('new').onclick = () => {
    pending++
    modules.reset()
    s.replace(fresh(s.draft.locale))
    toast('made')
  }
  button('open').onclick = () => {
    settle()
    picker.click()
  }
  picker.onchange = () => {
    const file = picker.files?.[0]
    picker.value = ''
    if (file) void open(file)
  }
  dropDraft(
    dialog,
    (file) => void open(file),
    () => toast('failed'),
  )
  async function open(file: File) {
    const request = ++pending
    const original = s.draft
    try {
      const head = await readSource(file, () => request === pending && s.draft === original)
      if (request !== pending) return
      if (s.draft !== original) {
        toast('draftChanged')
        return
      }
      const next = importFile(head)
      settle()
      modules.reset()
      s.replace(next)
      toast('opened')
    } catch {
      if (request === pending) toast('failed')
    }
  }
  input('multi').onchange = () => {
    const value = input('multi').checked
    s.edit((d) => {
      d.multilingual = value
    })
    refresh()
  }
  button('export').onclick = () => {
    settle()
    imprint.open()
    modules.show()
    dialog.showModal()
    opening.open()
    refresh()
  }
  button('close').onclick = () => dialog.close()
  dialog.addEventListener('close', () => {
    if (!dialog.open) {
      generation++
      wait.hidden = true
    }
  })
  for (const node of document.querySelectorAll<HTMLButtonElement>('[data-download]')) {
    node.onclick = async () => {
      if (dialog.open && (!opening.valid() || !imprint.keep())) return
      const step = ++generation
      const d = s.draft
      const kind = node.dataset.download
      try {
        if (kind === 'html')
          send(d.id + '.html', gamePage(d, kit, modules.files), 'text/html;charset=utf-8')
        else if (kind === 'web') {
          const { zip } = webPackage(d, kit, modules.files)
          send(d.id + '-web.zip', new Uint8Array(zip).buffer, 'application/zip')
        } else if (kind === 'review') {
          node.disabled = true
          wait.hidden = false
          const archive = await reviewPackage(d, kit, [...modules.files])
          if (step !== generation || !dialog.open || d !== s.draft) return
          send(d.id + '-review.zip', new Uint8Array(archive).buffer, 'application/zip')
        } else if (kind === 'zip')
          send(
            d.id + '.zip',
            new Uint8Array(gameArchive(d, kit, modules.files)).buffer,
            'application/zip',
          )
        else send(d.id + '.json', draftText(d), 'application/json;charset=utf-8')
        if (dialog.open) dialog.close()
        toast('exported')
      } catch {
        if (step !== generation) return
        if (dialog.open) dialog.close()
        toast('error')
      }
    }
  }
}
