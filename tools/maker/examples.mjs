/** @file 使用与作者相同的导出路径，正式范例在不同语言和下载入口间共享存档编号。 */
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { unzipSync, strFromU8 } from 'fflate'
import { openChrome } from '../chrome.mjs'
import { shelf } from '../../src/maker/examples/shelf.ts'
import { fromTiled } from '../../src/maker/editor/tiled-floor.ts'
import { gameArchive, gamePage, importFile } from '../../src/maker/files.ts'

import { works } from './works.mjs'

/** @brief 通过将要发布的创作页真实导出地面。拒绝缺图、非法格式或和发布版不一致的数据。 */
async function mapFile(src, key, ground) {
  const browser = await openChrome()
  try {
    const url = 'https://export.invalid/'
    const page = await browser.newPage()
    page.setDefaultTimeout(20000)
    await page.route('**/*', (route) =>
      route.request().url() === url
        ? route.fulfill({ path: src, contentType: 'text/html;charset=utf-8' })
        : route.abort(),
    )
    await page.goto(url)
    await page.context().setOffline(true)
    await page.click('#' + key + '-open')
    if (!(await page.isVisible('#floor-tab'))) await page.click('[data-tab=map]')
    if (!(await page.isVisible('#floor-studio'))) await page.click('#floor-tab')
    await page.click('#tmj summary')
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#tmj-export')])
    const bytes = await readFile(await download.path())
    const files = unzipSync(bytes)
    assert.deepEqual(Object.keys(files).sort(), ['README.txt', 'garden.png', 'ground.tmj'])
    assert.deepEqual(await fromTiled(JSON.parse(strFromU8(files['ground.tmj']))), ground)
    assert.equal(Buffer.from(files['garden.png']).toString('ascii', 1, 4), 'PNG')
    return bytes
  } finally {
    await browser.close()
  }
}

export async function packExamples(stage, name, kit) {
  const root = join(stage, name)
  for (const { title, key, save, map } of works) {
    const story = shelf.find((i) => i.id === key).create('zh-CN', save)
    const page = gamePage(story, kit)
    assert.deepEqual(importFile(page), story)
    const path = root + '-' + title
    await writeFile(path + '.html', page)
    await writeFile(path + '.zip', gameArchive(story, kit))
    if (map)
      await writeFile(path + '-Tiled.zip', await mapFile(root + '-maker.html', key, story.map.ground))
  }
}
