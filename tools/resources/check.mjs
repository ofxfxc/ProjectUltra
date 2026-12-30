/** @file 实际打开素材索引，在断网状态下切换动作、声音和语言。 */
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { readFile } from 'node:fs/promises'
import { openChrome } from '../chrome.mjs'
import { checkFonts } from '../../tests/fonts.mjs'

/** @brief 只向浏览器提供目录中登记的文件，任何未登记的读取都会导致验收失败。 */
export async function checkGallery(root, manifest) {
  const browser = await openChrome()
  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 780 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    const files = new Set(['index.html', 'manifest.json', 'LICENSE'])
    const { audio, sprites, waves, locales } = manifest
    for (const item of [...audio, ...sprites, ...waves, ...locales]) files.add(item.src)
    for (const item of sprites) files.add(item.path)
    await page.route('**/*', (r) => {
      const url = new URL(r.request().url()),
        file = url.pathname.slice(1)
      if (url.origin !== 'http://127.0.0.1' || !files.has(file)) {
        errors.push(file)
        return r.abort()
      }
      return r.fulfill({ path: join(root, file) })
    })
    await page.context().setOffline(true)
    await page.goto('http://127.0.0.1/index.html?lang=en')
    await page.waitForFunction(() => document.querySelector('#stats').textContent.includes('px'))
    await checkFonts(page, ['#lang', '#tabs button', '#stats', '#names button'])
    assert.equal(await page.getAttribute('html', 'lang'), 'en')
    const buttons = page.locator('#names button')
    assert.equal(await buttons.count(), sprites.length)
    const search = page.locator('#search')
    await search.fill('零点 cast')
    assert.equal(await page.locator('#names button:visible').count(), 1)
    await search.press('Enter')
    await page.waitForFunction(() => document.querySelector('#actor').textContent.includes('Tock'))
    await search.fill('Tock 冰封')
    assert.equal(await page.locator('#names button:visible').getAttribute('title'), 'field-tock')
    await page.locator('#tabs button').nth(2).click()
    await search.fill('＃１')
    assert.equal(await page.locator('#library button:visible').count(), 6)
    await search.fill('＃８ 退件戳')
    assert.equal(await page.locator('#library button:visible').count(), 6)
    await page.selectOption('#lang', 'ja')
    assert.equal(await page.locator('#library button:visible').count(), 6)
    await search.press('Escape')
    await page.locator('#tabs button').first().click()
    assert.equal(await search.inputValue(), 'Tock 冰封')
    await search.fill('宝箱 close')
    assert.equal(await page.locator('#names button:visible').getAttribute('title'), 'field-prop-chest')
    await search.press('Enter')
    await page.waitForFunction(() => document.querySelector('#actor').textContent.includes('宝箱'))
    await page.selectOption('#tag', 'open')
    assert.equal(await page.textContent('#tag option:checked'), '開く')
    await search.fill('拉杆 reset')
    assert.equal(await page.locator('#names button:visible').getAttribute('title'), 'field-prop-lever')
    await search.fill('no-such-id')
    assert.equal(await page.locator('#names button:visible').count(), 0)
    await search.press('Escape')
    await page.selectOption('#lang', 'en')
    // 未解码的旧图不能覆盖后选中的角色。
    await page.evaluate(() => {
      const list = document.querySelectorAll('#names button')
      for (const i of [3, 1, 0]) list[i].click()
    })
    await page.waitForFunction(() => document.querySelector('#tag').value === 'walk-right')
    await page.locator('#at').fill('2')
    assert.equal(await page.textContent('#frame'), '3 / 4')
    for (const [lang, width] of [
      ['zh-CN', 320],
      ['en', 393],
      ['ja', 980],
    ]) {
      await page.setViewportSize({ width, height: 707 })
      await page.selectOption('#lang', lang)
      assert.equal(await page.getAttribute('html', 'lang'), lang)
      for (let i = 0; i < 6; i++) {
        await page.locator('#tabs button').nth(i).click()
        assert.ok(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          lang + ' / ' + i,
        )
        if (i >= 1 && i <= 3) {
          const clips = audio.filter((item) => item.type === ['', 'effects', 'voices', 'tracks'][i])
          assert.equal(await page.locator('#library button').count(), clips.length)
          if (lang === 'en') {
            await page.locator('#library button').last().click()
            await page.waitForFunction(() => document.querySelector('audio').readyState >= 2)
            const length = await page.evaluate(() => document.querySelector('audio').duration)
            const clip = clips.at(-1)
            assert.ok(Math.abs(length - clip.frames / clip.rate) < 0.002)
          }
        } else if (i >= 4) {
          const choices = i === 4 ? waves : locales
          const link = page.locator('#files a')
          assert.equal(await link.count(), choices.length)
          if (lang === 'en') {
            const [saved] = await Promise.all([page.waitForEvent('download'), link.first().click()])
            assert.deepEqual(
              await readFile(await saved.path()),
              await readFile(join(root, choices[0].src)),
            )
          }
        }
      }
    }
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
