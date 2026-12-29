import { chromium } from 'playwright-core'
import { readFile, access } from 'node:fs/promises'
import { createServer } from 'node:http'
import { once } from 'node:events'
import assert from 'node:assert/strict'

const html = await readFile(new URL('../index.html', import.meta.url))
const server = createServer((req, res) => {
  if (req.url !== '/') return res.writeHead(404).end()
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(html)
})
let browser
try {
  let executablePath = process.env.CHROME_PATH
  if (!executablePath) {
    for (const file of ['/usr/bin/chromium', '/usr/bin/google-chrome', chromium.executablePath()]) {
      if (
        await access(file).then(
          () => true,
          () => false,
        )
      ) {
        executablePath = file
        break
      }
    }
  }
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const url = 'http://127.0.0.1:' + server.address().port + '/'
  browser = await chromium.launch({ executablePath, headless: true })
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  page.setDefaultTimeout(12000)
  const errors = [],
    requests = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => requests.push(r.url()))
  await page.goto(url)
  await page.context().setOffline(true)
  const state = async (prefix) =>
    page.waitForFunction(
      (value) => document.querySelector('#screen').dataset.state?.startsWith(value),
      prefix,
    )
  async function press(...keys) {
    for (const k of keys) {
      await page.keyboard.press(k)
      await page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))),
      )
    }
  }
  const mode = async (m) => page.click('[data-mode="' + m + '"]')
  await state('battle/command')
  assert.equal(
    await page.evaluate(() => {
      const c = document.querySelector('canvas').getContext('2d')
      return c.getImageData(1, 271, 1, 1).data[1]
    }),
    234,
  )
  await press('p')
  await state('battle/command/true')
  await press('p', 'm')
  await state('battle/command/false/false')
  // 三人防御 → 计时弹幕 → 进入下一轮。
  for (let i = 0; i < 3; i++) await press('ArrowLeft', 'z')
  await state('battle/log')
  await press('z')
  await state('battle/wave')
  await page.keyboard.down('ArrowLeft')
  await page.waitForTimeout(240)
  await page.keyboard.up('ArrowLeft')
  await state('battle/command')
  await mode('world')
  await state('world/map')
  await page.click('#save')
  await press('z')
  await state('world/dialogue')
  await press('z')
  await state('world/command')
  // 两次行动积累饶恕值，第三人饶恕。
  for (let i = 0; i < 2; i++) await press('ArrowRight', 'z', 'z', 'z')
  await press('ArrowLeft', 'ArrowLeft', 'z', 'z')
  await state('world/log')
  await press('z')
  await state('world/won')
  await press('z')
  await state('world/dialogue')
  await page.click('#load')
  await state('world/map')
  await page.keyboard.down('ArrowRight')
  await page.waitForFunction(() => document.querySelector('#screen').dataset.state.endsWith('/cape'))
  await page.keyboard.up('ArrowRight')
  await mode('practice')
  await press('x', 'x')
  await state('practice/practice/false/false/2/')
  await press('z')
  assert.deepEqual(errors, [])
  assert.deepEqual(requests, [url])
  console.log('PASS 离线单页、暂停、声音、三人防御、弹幕、剧情饶恕、存读档、切换地图、重力练习')
  const touch = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  touch.on('pageerror', (e) => errors.push(e.message))
  await touch.goto(url)
  await touch.waitForSelector('#screen[data-state]')
  assert.ok(await touch.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await touch.tap('[data-key=ok]')
  await touch.waitForSelector('[data-state^="battle/target"]')
  await touch.tap('[data-key=back]')
  await touch.waitForSelector('[data-state^="battle/command"]')
  assert.deepEqual(errors, [])
  console.log('PASS 手机竖屏、触控确认与返回')
} finally {
  await browser?.close()
  server.close()
}
