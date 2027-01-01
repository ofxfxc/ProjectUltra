/** @file 开发环境专用的窗口操作。仅演练固定内置示例，检查备份和重新进入。 */
const { app, BrowserWindow } = require('electron')
const { writeFileSync, readFileSync } = require('node:fs')
const { join } = require('node:path')
const assert = require('node:assert/strict')
const { setTimeout: tick } = require('node:timers/promises')
const mode = process.env.ULTRA_TEST_CASE
const out = process.env.ULTRA_TEST_RESULT
assert.ok(out && ['hidden', 'early', 'first', 'resume', 'upgrade', 'reopen'].includes(mode))
app.setPath('appData', out)
function fail(e) {
  console.error(e.stack || e)
  app.exit(2)
}
process.on('uncaughtException', fail)
process.on('unhandledRejection', fail)
setTimeout(() => fail(Error('No result before timeout')), 65_000).unref()
app.on('browser-window-created', (_, window) => {
  const c = window.webContents,
    ses = c.session
  assert.equal(ses.isSpellCheckerEnabled(), false)
  assert.deepEqual(ses.getSpellCheckerLanguages(), [])
  if (mode === 'hidden') {
    const order = []
    c.once('did-start-navigation', () => {
      order.push('navigate')
      setImmediate(() => {
        assert.equal(window.isVisible(), false)
        window.close()
      })
    })
    window.once('show', () => fail(Error('Window revealed during a canceled launch')))
    window.once('close', () => order.push('close'))
    window.once('closed', () => {
      order.push('closed')
      assert.deepEqual(order, ['navigate', 'close', 'closed'])
      writeFileSync(join(out, mode + '.json'), JSON.stringify({ mode, completed: true, order }))
      console.log('PASS', mode, order)
    })
    return
  }
  if (mode === 'early') {
    const order = []
    c.once('did-finish-load', () => order.push('load'))
    window.once('ready-to-show', () => order.push('paint'))
    window.once('show', () => {
      order.push('show')
      assert.equal(order.length, 3)
      assert.ok(order.includes('paint') && order.includes('load'))
      setImmediate(() => window.close())
    })
    window.once('closed', () => {
      order.push('closed')
      assert.deepEqual(order.slice(-2), ['show', 'closed'])
      writeFileSync(join(out, mode + '.json'), JSON.stringify({ mode, completed: true, order }))
      console.log('PASS', mode, order)
    })
    return
  }
  const messages = []
  c.on('console-message', (msg) => {
    if (msg.level === 'error' || msg.level === 'warning') messages.push(msg.message?.slice(0, 180))
  })
  c.on('did-fail-load', (_, code, msg) => console.error('load', code, msg))
  c.once('did-finish-load', async () => {
    const run = (code) => c.executeJavaScript(code, true)
    const read = () =>
      run(
        '({title:document.title,lang:document.documentElement.lang, focus:document.querySelector("main")?.dataset.focus,stage:document.querySelector("canvas")?.dataset.stage,room:document.querySelector("canvas")?.dataset.room,line:document.querySelector("canvas")?.dataset.line,activity:document.querySelector("canvas")?.dataset.activity,storage:Object.keys(localStorage),on:document.activeElement?.id})',
      )
    const wait = async (sel) => {
      for (let i = 0; i < 230; i++) {
        if (await run('!!document.querySelector(' + JSON.stringify(sel) + ')')) return
        await tick(40)
      }
      console.error('waiting for', sel, await read(), messages)
      throw Error('Missing ' + sel)
    }
    const click = async (sel) => {
      await wait(sel)
      await run('document.querySelector(' + JSON.stringify(sel) + ').click()')
      await tick(210)
    }
    // 低帧率下仅等固定毫秒可能在一次绘制之间发完一串按键。
    const { nextInputStep } = await import('./input-step.mjs')
    const draw = () => run('(' + nextInputStep.toString() + ')().then(()=>true)')
    const keys = async (...seq) => {
      for (const keyCode of seq) {
        window.focus()
        c.focus()
        await draw()
        assert.equal(await run('document.hasFocus()'), true, '窗口未获得焦点 ' + keyCode)
        c.sendInputEvent({ type: 'keyDown', keyCode })
        await draw()
        c.sendInputEvent({ type: 'keyUp', keyCode })
        await draw()
      }
    }
    const shot = async (name) => {
      await tick(100)
      writeFileSync(join(out, name + '.png'), (await window.capturePage()).toPNG())
    }
    window.show()
    window.focus()
    c.focus()
    await wait('main[data-focus]')
    await run('document.fonts.ready.then(()=>true)')
    await tick(260)
    console.log(mode, c.getURL(), await read(), messages)
    assert.match(c.getURL(), /^ultra-game:\/\/player\/index\.html$/)
    const isolation = await run(
      '({require:typeof require,process:typeof process,desktop:typeof electron,secure:isSecureContext,dialogs:window.open("about:blank")===null})',
    )
    console.log(isolation)
    assert.deepEqual(isolation, {
      require: 'undefined',
      process: 'undefined',
      desktop: 'undefined',
      secure: true,
      dialogs: true,
    })
    assert.equal(BrowserWindow.getAllWindows().length, 1)
    const map = 'main:not([data-cover]) canvas[data-stage=map]'
    const focus = (k) => wait('main[data-focus="' + k + '"]')
    const save = () => run('localStorage.getItem(Object.keys(localStorage).find(k=>k.endsWith(":2")))')
    if (mode === 'first') {
      await focus('new')
      await shot('title')
      const dimensions = () =>
        run(
          '(()=>{const c=document.querySelector("canvas"),b=c.getBoundingClientRect();return {width:b.width,height:b.height,logical:[c.width,c.height],header:getComputedStyle(document.querySelector("header")).display,density:devicePixelRatio,room:Math.min(innerWidth,innerHeight*16/9)}})()',
        )
      const size = async (mode) => {
        for (let i = 0; i < 50; i++) {
          const dim = await dimensions()
          const step = 768 / dim.density
          const expected =
            mode === 'fit'
              ? dim.room
              : Math.min(dim.room, Math.max(step, Math.floor(dim.room / step) * step))
          if (
            dim.header === 'none' &&
            Math.abs(dim.width - expected) < 1 &&
            Math.abs(dim.height - (expected * 9) / 16) < 1
          ) {
            assert.deepEqual(dim.logical, [768, 432])
            return
          }
          await tick(60)
        }
        throw Error(mode + ' size ' + JSON.stringify(await dimensions()))
      }
      const original = await dimensions()
      await keys('F9')
      await size('pixel')
      await shot('pixel')
      await keys('F10')
      await size('fit')
      await shot('fit')
      await keys('F10')
      assert.deepEqual(await dimensions(), original)
      await keys('Z')
      await wait('canvas[data-stage=dialogue]')
      const lines = new Set()
      for (let i = 0; i < 14; i++) {
        const state = await read()
        if (state.stage !== 'dialogue') break
        if (i === 1) await shot('dialogue')
        lines.add(state.line)
        await keys('Z')
      }
      console.log('lines', lines)
      assert.equal(lines.size, 3)
      await wait(map)
      await shot('map')
      await click('[data-store=save]')
      await wait('canvas[data-activity="save/menu"]')
      await keys('Down', 'Down', 'Z', 'X')
      await wait(map)
      const text = await save()
      assert.ok(JSON.parse(text).world.flags.includes('pier.circuit.A'))
      writeFileSync(join(out, 'progress.json'), text)
      await click('[data-store=load]')
      await focus('file/2')
      await keys('Down', 'Z')
      await wait('#files[open]')
      await shot('backup')
      const file = join(out, 'backup.json')
      const download = new Promise((resolve, reject) => {
        ses.once('will-download', (event, item) => {
          console.log('download', event.defaultPrevented, item.getMimeType())
          if (event.defaultPrevented) return reject(Error('Save was canceled'))
          item.setSavePath(file)
          item.once('done', (_, status) => (status === 'completed' ? resolve() : reject(Error(status))))
        })
      })
      await click('[data-backup="2"]')
      await download
      assert.equal(readFileSync(file, 'utf8'), text)
      console.log('BACKUP', text.length)
    } else {
      if (mode === 'resume') assert.equal(window.getTitle(), 'Paper trail')
      await focus('continue')
      const old = readFileSync(join(out, 'progress.json'), 'utf8')
      assert.equal(await save(), old)
      const menuKey = () =>
        run(
          'JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith("project-ultra:preferences:"))))?.controls?.keys?.menu',
        )
      if (mode === 'upgrade') {
        // 在读旧档前改键。偏好从设备读取，不能被旧剧情覆盖。
        await keys('Down')
        await focus('options')
        await keys('Z', 'Up')
        await focus('controls')
        await keys('Z', 'Z', 'Down', 'Down')
        await focus('keyboard/menu')
        await keys('Z', 'L')
        assert.equal(await menuKey(), 'KeyL')
        await shot('remapped')
        await keys('X', 'X', 'X')
        await focus('options')
        await keys('Up')
        await focus('continue')
      }
      if (mode === 'reopen') assert.equal(await menuKey(), 'KeyL')
      await keys('Z')
      await focus('file/2')
      if (mode === 'resume') await shot('resume')
      await keys('Z')
      await wait(map)
      assert.equal((await read()).room, JSON.parse(old).world.room)
      if (mode !== 'resume') {
        assert.equal(await menuKey(), 'KeyL')
        assert.equal(await save(), old)
        if (mode === 'upgrade') await shot('continued')
        await keys('C')
        await wait(map)
        await keys('L')
        await wait('canvas[data-state=bag]')
        if (mode === 'reopen') await shot('inventory')
        await keys('X')
        await wait(map)
        assert.equal(await save(), old)
      }
      console.log('RESUMED')
    }
    console.log('after', await read(), messages)
    assert.deepEqual(
      messages.filter((x) =>
        /Content Security Policy|Uncaught|Refused to|failed to load resource/i.test(x),
      ),
      [],
    )
    assert.equal(await run('fetch("https://example.invalid/test").then(()=>false,()=>true)'), true)
    assert.equal(
      await run(
        'new Promise(r=>{let block=true; const s=document.createElement("script");s.textContent="window.__qa=1";document.head.append(s);setTimeout(()=>r(!window.__qa),20)})',
      ),
      true,
    )
    await run('location.assign("https://example.invalid/")').catch(() => {})
    await tick(200)
    assert.equal(c.getURL(), 'ultra-game://player/index.html')
    writeFileSync(
      join(out, mode + '.json'),
      JSON.stringify({ mode, completed: true, isolation, stage: await read() }),
    )
    console.log('PASS', mode)
    app.quit()
  })
})
require('./main.cjs')
