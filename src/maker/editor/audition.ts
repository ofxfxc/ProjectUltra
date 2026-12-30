/** @file 编辑时短按试听。与正式播放器的音量、停顿、节拍和背景音乐互不影响。 */
import { voices, voicePCM } from '../../player/index.ts'
import type { Session } from './state.ts'
import { button, hint } from './dom.ts'

/** @brief 按当前字速预听一小句。切页、改值、开始试玩或再按一次时释放设备。 */
export function audition(book: Session) {
  let active: { context: AudioContext; node: HTMLButtonElement } | undefined
  function stop() {
    const last = active
    if (!last) return
    active = undefined
    last.node.setAttribute('aria-pressed', 'false')
    if (last.context.state !== 'closed') void last.context.close().catch(() => {})
  }
  for (const [id, key] of [
    ['hearGuide', 'voice'],
    ['hearEnemy', 'enemyVoice'],
  ] as const) {
    const node = button(id)
    node.setAttribute('aria-pressed', 'false')
    node.onclick = () => {
      const finish = active?.node === node
      stop()
      if (finish) return
      const failed = () => {
        stop()
        hint(node, book.tr('noAudio'))
      }
      try {
        const ctx = new AudioContext()
        active = { context: ctx, node }
        node.setAttribute('aria-pressed', 'true')
        hint(node, book.tr(id))
        const voice = voices[key === 'enemyVoice' ? book.role().enemyVoice : book.draft.voice]
        const rate = 24000
        const dt = Math.ceil(Math.max(1 / book.draft.rate, voice.interval) * rate)
        const samples = [0, 1, 2, 4, 5, 6]
        const data = ctx.createBuffer(1, 6 * dt + Math.ceil(voice.length * rate), rate)
        const pcm = data.getChannelData(0)
        samples.forEach((at, i) => {
          const chunk = voicePCM(voice, i, rate)
          for (let j = 0; j < chunk.length; j++) pcm[at * dt + j] += chunk[j] * 0.8
        })
        const src = ctx.createBufferSource()
        src.buffer = data
        src.connect(ctx.destination)
        src.onended = () => {
          if (active?.context === ctx) stop()
        }
        src.start()
        void ctx.resume().catch(() => {
          if (active?.context === ctx) failed()
        })
      } catch {
        failed()
      }
    }
  }
  window.addEventListener('pagehide', stop)
  return stop
}
