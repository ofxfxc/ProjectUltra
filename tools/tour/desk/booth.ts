/** @file 临时装入可信的本地玩家网页。父页面不在自身上下文中执行玩家源码。 */
import { connect, type Request, type Reply } from './protocol.ts'

declare const __GUEST__: string
export interface GameFile {
  html: string
  sha256: string
  name: string
}

/** @brief 先按原始字节绑定版本。文件未通过检查时不创建玩家窗口。 */
export async function gameFile(file: File): Promise<GameFile> {
  if (!file.size || file.size > 64 * 1024 * 1024) throw Error('file')
  const bytes = await file.arrayBuffer()
  const html = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  if (
    !/<head\s*>/i.test(html) ||
    !/<main\b/i.test(html) ||
    !/<canvas\b/i.test(html) ||
    !html.includes('data-store=')
  )
    throw Error('file')
  if (!globalThis.crypto?.subtle) throw Error('digest')
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  const sha256 = [...new Uint8Array(hash)].map((n) => n.toString(16).padStart(2, '0')).join('')
  return { html, sha256, name: file.name }
}
const fit = `<style>
html,body,body main,body main canvas{width:100%!important;height:100%!important;max-height:none!important;max-width:none!important;overflow:hidden!important;margin:0!important;padding:0!important;border:none!important;background:#070615!important}
body{display:block!important}
body main{position:relative!important;display:block!important}
body main canvas{position:absolute!important;inset:0!important;display:block!important;object-fit:contain!important;z-index:3!important}
body main header,body main footer{position:absolute!important;top:0!important;left:0!important;opacity:0!important;pointer-events:none!important}
</style>`

type Call<N extends Request['op']> = Extract<Request, { op: N }>
type Answer<N extends Request['op']> = Extract<Reply, { op: N }>

/** @brief 单个播放器、单个请求。销毁时立即拒绝还在等待的请求。 */
export class Booth {
  private child?: HTMLIFrameElement
  private port?: MessagePort
  private cancel?: () => void
  private focus = (e: MessageEvent) => {
    if (e.source === this.child?.contentWindow && e.data === 'ultra.take.focus') {
      window.focus()
      this.child?.blur()
    }
  }
  private wait<T>(ms: number, invoke: (ok: (value: T) => void, no: (reason: Error) => void) => void) {
    if (this.cancel) throw Error('busy')
    return new Promise<T>((resolve, reject) => {
      const id = setTimeout(() => no(Error('timeout')), ms)
      const done = () => {
        clearTimeout(id)
        this.cancel = undefined
      }
      const no = (reason: Error) => {
        done()
        reject(reason)
      }
      this.cancel = () => no(Error('closed'))
      try {
        invoke((v) => {
          done()
          resolve(v)
        }, no)
      } catch (e) {
        no(e instanceof Error ? e : Error('file'))
      }
    })
  }
  async open(parent: HTMLElement, file: GameFile, locale: string, label: string) {
    if (this.child) throw Error('busy')
    const frame = document.createElement('iframe')
    frame.sandbox.add('allow-scripts')
    if ('featurePolicy' in document || 'permissionsPolicy' in document) frame.allow = 'autoplay'
    frame.tabIndex = -1
    frame.referrerPolicy = 'no-referrer'
    frame.title = label
    this.child = frame
    const ch = new MessageChannel()
    this.port = ch.port1
    window.addEventListener('message', this.focus)
    try {
      await this.wait<void>(18000, (ok, no) => {
        frame.onload = () => {
          frame.onload = null
          frame.onerror = null
          ok()
        }
        frame.onerror = () => no(Error('file'))
        frame.srcdoc = file.html
          .replaceAll(
            '<button type="submit" data-text="aboutClose" autofocus>',
            '<button type="submit" data-text="aboutClose">',
          )
          .replace(
            /<head\s*>/i,
            () => '<head><meta charset="utf-8">' + fit + '<script>' + __GUEST__ + '</script>',
          )
        parent.replaceChildren(frame)
      })
      frame.contentWindow!.postMessage(connect, '*', [ch.port2])
      return await this.ask({ op: 'start', locale })
    } catch (e) {
      this.close()
      throw e
    }
  }
  ask<N extends Request['op']>(request: Call<N> & { op: N }): Promise<Answer<N>> {
    const port = this.port
    if (!port) throw Error('closed')
    return this.wait<Answer<N>>(15000, (ok, no) => {
      port.onmessage = (event: MessageEvent<Reply>) => {
        port.onmessage = null
        const r = event.data
        if (r?.op === 'error') no(Error(String(r.reason).slice(0, 360)))
        else if (r?.op !== request.op) no(Error('reply'))
        else ok(r as Answer<N>)
      }
      port.postMessage(request)
    })
  }
  close() {
    this.cancel?.()
    window.removeEventListener('message', this.focus)
    this.port?.close()
    this.child?.remove()
    this.port = undefined
    this.child = undefined
  }
}
