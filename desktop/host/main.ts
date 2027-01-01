/** @file 桌面入口没有预载脚本和 Node 桥。来自玩家页的所有操作仍使用浏览器标准能力。 */
import { app, BrowserWindow, dialog, Menu, protocol, screen, session } from 'electron'
import { readFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { identity, type Identity } from '../src/settings.ts'
import { present } from './present.ts'
import { display } from './display.ts'
import { allowed, entry, scheme, policy, backup } from './policy.ts'

interface Manifest extends Identity {
  scripts: string[]
  sha256: string
  icon: boolean
}
const file = (name: string) => readFileSync(join(app.getAppPath(), name))
const meta: Manifest = JSON.parse(file('game.json').toString('utf8'))
const game = identity(meta)
const data = join(app.getPath('appData'), game.id)
mkdirSync(data, { recursive: true, mode: 0o700 })
app.setPath('userData', data)
app.setPath('sessionData', data)
app.setName(game.name)
app.setAppUserModelId(game.id)
app.enableSandbox()
app.commandLine.appendSwitch('disable-background-networking')
protocol.registerSchemesAsPrivileged([{ scheme, privileges: { standard: true, secure: true } }])

let window: BrowserWindow | undefined
let closing = false
function stop(message: string) {
  if (closing) return
  closing = true
  dialog.showErrorBox(game.name, message)
  app.exit(1)
}

/** @brief 只向顶层文档提供打包时确认过的字节。不会将 URL 路径映射成系统路径。 */
async function run() {
  const html = file('index.html')
  if (createHash('sha256').update(html).digest('hex') !== meta.sha256) throw Error('Player file changed')
  const csp = policy(meta.scripts)
  const ses = session.defaultSession
  // 窗口的 spellcheck 只管渲染页。离线宿主也要关闭会话词典。
  ses.setSpellCheckerEnabled(false)
  ses.setSpellCheckerLanguages([])
  ses.protocol.handle(scheme, (req) => {
    if (req.url !== entry || req.method !== 'GET') return new Response(null, { status: 404 })
    return new Response(new Uint8Array(html), {
      headers: {
        'Content-Type': 'text/html;charset=utf-8',
        'Content-Security-Policy': csp,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
      },
    })
  })
  ses.webRequest.onBeforeRequest((req, reply) =>
    reply({ cancel: !allowed(req.url, req.method, req.resourceType) }),
  )
  ses.setPermissionRequestHandler((_wc, _permission, reply) => reply(false))
  ses.setPermissionCheckHandler(() => false)
  ses.setDevicePermissionHandler(() => false)
  ses.on('will-download', (event, item, from) => {
    const name = item.getFilename()
    if (
      from !== window?.webContents ||
      from.getURL() !== entry ||
      !backup(item.getURL(), item.getMimeType(), name)
    ) {
      event.preventDefault()
      return
    }
    item.setSaveDialogOptions({
      defaultPath: join(app.getPath('downloads'), name),
      filters: [{ name: 'JSON', extensions: ['json'] }],
    })
  })
  Menu.setApplicationMenu(null)
  const stage = new BrowserWindow({
    title: game.name,
    width: 1152,
    height: 720,
    minWidth: 480,
    minHeight: 340,
    useContentSize: true,
    show: false,
    backgroundColor: '#090912',
    autoHideMenuBar: true,
    icon: meta.icon ? join(app.getAppPath(), 'game.png') : undefined,
    webPreferences: {
      session: ses,
      nodeIntegration: false,
      nodeIntegrationInWorker: false,
      nodeIntegrationInSubFrames: false,
      sandbox: true,
      contextIsolation: true,
      webSecurity: true,
      webviewTag: false,
      allowRunningInsecureContent: false,
      devTools: false,
      spellcheck: false,
      navigateOnDragDrop: false,
    },
  })
  stage.on('page-title-updated', (event) => event.preventDefault())
  window = stage
  const contents = stage.webContents
  contents.setWindowOpenHandler(() => ({ action: 'deny' }))
  contents.on('will-navigate', (event) => event.preventDefault())
  contents.on('will-frame-navigate', (event) => event.preventDefault())
  contents.on('will-redirect', (event) => event.preventDefault())
  contents.on('will-attach-webview', (event) => event.preventDefault())
  const layout = display(stage, screen)
  contents.on('before-input-event', (event, key) => {
    if (key.type !== 'keyDown' || key.isAutoRepeat || key.control || key.alt || key.meta || key.shift)
      return
    if (key.key === 'F9' || key.key === 'F10') {
      event.preventDefault()
      layout(key.key === 'F9' ? 'pixel' : 'fit')
    }
    if (key.key === 'F11' || (stage.isFullScreen() && key.key === 'Escape')) {
      event.preventDefault()
      stage.setFullScreen(!stage.isFullScreen())
    }
  })
  contents.on('render-process-gone', (_event, info) => {
    if (info.reason !== 'clean-exit')
      stop('The game stopped (' + info.reason + '). Please reopen it and load a save.')
  })
  stage.on('closed', () => {
    window = undefined
  })
  await present(stage, entry)
}

if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => {
    if (window?.isMinimized()) window.restore()
    if (window?.isVisible()) window.focus()
  })
  app.on('before-quit', () => {
    closing = true
  })
  app.on('window-all-closed', () => app.quit())
  app
    .whenReady()
    .then(run)
    .catch(() => stop('Unable to start the game. Check the package and try again.'))
}
