/** @file 在离线宿主页中测试真实播放器、原生窗口、输入与异步准入的生命周期。 */
import { build } from 'esbuild'
import assert from 'node:assert/strict'

const app = `
import {Player,HostedSession} from './src/player/index.ts'
import {makeGame} from './src/maker/project/game.ts'
import {fresh} from './src/maker/defaults.ts'
import {modal} from './starter/src/dialog.ts'
let player
const status=document.querySelector('output')
const start=document.getElementById('check')
const info=document.getElementById('help')
const pause=document.getElementById('pause')
const page=document.querySelector('dialog')
const canvas=document.querySelector('canvas')
const pending=[]
const session=new HostedSession({
  check(signal){
    return new Promise(resolve=>pending.push({signal,resolve}))
  },
  start(){
    player=new Player(canvas, makeGame(fresh()), {drawMap(c){c.fillStyle='#183841';c.fillRect(0,0,768,432)}})
    info.onclick=modal(player,page,info)
    player.start(p=>{
      if(p.failure) throw Error('player halted')
      status.dataset.frame=p.frames
      status.dataset.paused=String(p.paused)
      status.dataset.owners=p.suspensions.join(' ')
    })
    return player
  },
})
start.onclick=()=>session.check()
document.getElementById('allow').onclick=()=>pending.at(-1).resolve({allow:true,validForMs:120000})
document.getElementById('deny').onclick=()=>session.revoke()
document.getElementById('stop').onclick=()=>session.dispose()
pause.onclick=()=>player.pause(!player.paused)
session.addEventListener('change',()=>{
  status.textContent=session.status
  status.dataset.disposed=String(player?.signal.aborted??false)
})
`

/** @brief 使用真实 DOM 点击和键盘，宿主结果只来自内存。 */
export async function hostedBrowser(browser) {
  const result = await build({
    stdin: { contents: app, resolveDir: process.cwd(), loader: 'ts' },
    bundle: true,
    platform: 'browser',
    format: 'iife',
    write: false,
    minify: true,
    target: 'es2022',
  })
  const body =
    `<!doctype html><meta charset="utf-8">
  <button id="check">check</button><button id="allow">allow</button>
  <button id="help">help</button><button id="deny">deny</button>
  <button id="pause">pause</button><button id="stop">stop</button>
  <output>idle</output><canvas></canvas>
  <dialog id="details"><form method="dialog"><button id="close">close</button></form></dialog>
  <script>` +
    result.outputFiles[0].text +
    `</script>`
  const page = await browser.newPage({ hasTouch: true })
  const errors = []
  const url = 'https://host.invalid/'
  const state = page.locator('output')
  const click = (name) => page.locator('#' + name).click()
  const frame = async () => Number(await state.getAttribute('data-frame'))
  const wait = async (value) => page.waitForSelector('output' + value, { state: 'attached' })
  page.on('pageerror', (e) => errors.push(e.message))
  try {
    await page.context().setOffline(true)
    await page.route('**/*', (r) =>
      r.request().url() === url ? r.fulfill({ body, contentType: 'text/html' }) : r.abort(),
    )
    await page.goto(url)
    await click('check')
    assert.equal(await state.textContent(), 'checking')
    assert.equal(await state.getAttribute('data-frame'), null)
    await click('deny')
    await click('allow')
    assert.equal(await state.textContent(), 'denied')
    assert.equal(await state.getAttribute('data-frame'), null)
    await click('check')
    await click('allow')
    await page.waitForFunction(() => Number(document.querySelector('output').dataset.frame) > 3)
    await click('help')
    await wait('[data-owners="dialog/details"]')
    const stopped = await frame()
    // 当前原生窗口会阻止指针操作其它控件。用宿主回调模拟窗口打开期间收到的撤销通知。
    await page.evaluate(() => document.getElementById('deny').click())
    await wait('[data-owners="dialog/details host/session"]')
    await click('close')
    await wait('[data-owners="host/session"]')
    await page.keyboard.press('KeyP')
    await page.keyboard.press('Enter')
    await page.locator('canvas').tap()
    await page.locator('canvas').click()
    assert.equal(await frame(), stopped)
    await click('check')
    await click('allow')
    await wait('[data-paused="false"]')
    await page.waitForFunction(
      (n) => Number(document.querySelector('output').dataset.frame) > n,
      stopped,
    )
    await click('pause')
    await wait('[data-paused="true"]')
    const manual = await frame()
    await click('check')
    await wait('[data-owners="host/session"]')
    await click('allow')
    await wait('[data-owners=""]')
    assert.equal(await state.getAttribute('data-paused'), 'true')
    assert.equal(await frame(), manual)
    await click('stop')
    await wait('[data-disposed="true"]')
    await click('check')
    assert.equal(await state.textContent(), 'closed')
    assert.deepEqual(errors, [])
    console.log('PASS 会话、窗口、键盘、触屏与播放器卸载')
  } finally {
    await page.close()
  }
}
