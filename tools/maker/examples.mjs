/** @file 使用与作者相同的导出路径，正式范例在不同语言和下载入口间共享存档编号。 */
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { unzipSync, strFromU8 } from 'fflate'
import { openChrome } from '../chrome.mjs'
import { shelf } from '../../src/maker/examples/shelf.ts'
import { readDraft } from '../../src/maker/project/draft.ts'
import { tiledWorld } from '../../src/maker/editor/tiled-world.ts'
import { applyMaps, checkMaps } from '../../src/maker/editor/tiled-import.ts'
import { fromTiled } from '../../src/maker/editor/tiled-floor.ts'
import { webPackage } from '../../src/maker/publish/web.ts'
import { gameArchive, gamePage, importFile } from '../../src/maker/files.ts'

import { works } from './works.mjs'

/** @brief 通过将要发布的创作页真实导出地面。拒绝缺图、非法格式或和发布版不一致的数据。 */
async function mapFile(src, key, story, map) {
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
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.click(map === 'world' ? '#tmj-world' : '#tmj-export'),
    ])
    const bytes = await readFile(await download.path())
    const files = unzipSync(bytes)
    const read = (name) => JSON.parse(strFromU8(files[name]))
    if (map === 'world') {
      const world = read('atlas.world')
      assert.deepEqual(world, tiledWorld(story))
      const names = world.maps.map((row) => row.fileName)
      assert.deepEqual(
        Object.keys(files).sort(),
        ['README.txt', 'garden.png', 'atlas.world', ...names].sort(),
      )
      const restored = readDraft(story)
      applyMaps(restored, await checkMaps(restored, names.map(read)))
      assert.deepEqual(restored, story)
    } else {
      assert.deepEqual(Object.keys(files).sort(), ['README.txt', 'garden.png', 'ground.tmj'])
      assert.deepEqual(await fromTiled(read('ground.tmj')), story.map.ground)
    }
    assert.equal(Buffer.from(files['garden.png']).toString('ascii', 1, 4), 'PNG')
    return bytes
  } finally {
    await browser.close()
  }
}

/** @brief 候选版和正式版使用完全相同的草稿、存档槽位与导出路径。 */
export function renderExample({ key, save }, kit) {
  const entry = shelf.find((i) => i.id === key)
  if (!entry) throw Error('找不到短篇 ' + key)
  const story = entry.create('zh-CN', save)
  const page = gamePage(story, kit)
  assert.deepEqual(importFile(page), story)
  return { story, page }
}

export async function packExamples(stage, name, kit) {
  const root = join(stage, name)
  for (const { title, key, save, map, web } of works) {
    const { story, page } = renderExample({ key, save }, kit)
    const path = root + '-' + title
    await writeFile(path + '.html', page)
    await writeFile(path + '.zip', gameArchive(story, kit))
    if (web) {
      const { zip } = webPackage(story, kit)
      const files = unzipSync(zip)
      assert.deepEqual(Object.keys(files), ['index.html', 'CREDITS.txt', 'NOTICES.txt'])
      assert.equal(strFromU8(files['index.html']), page)
      await writeFile(path + '-Web.zip', zip)
    }
    if (map) await writeFile(path + '-Tiled.zip', await mapFile(root + '-maker.html', key, story, map))
  }
}
