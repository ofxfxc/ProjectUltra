/** @file 从《折潮岬》标题页进入同一张地图，依次切换三个视角。从每次实际存档核对视角和操作模式。 */
import assert from 'node:assert/strict'
import { openChrome } from './chrome.mjs'
import { launch } from './bench-frame.mjs'

const browser = await openChrome()
try {
  const { page, sample, press, report } = await launch(browser, process.argv[2] ?? 'tidefold.html')
  await page.waitForSelector('#title:not([hidden])')
  await press('z')
  await page.waitForSelector('[data-state$="/tidefold"][data-stage="map"]')
  const verify = async (view) => {
    await press('1')
    const world = await page.evaluate(
      () => JSON.parse(localStorage.getItem('ultra:ultra-tidefold-1')).world,
    )
    assert.equal(world.room, 'tidefold')
    assert.deepEqual(world.components['state/map-fold'].states, [view])
    assert.equal(world.flags.includes('tide.side'), view === 'page')
    const camera = world.components['tide/camera']
    assert.ok(!camera.motion)
    assert.equal(camera.pose.perspective > 0, view === 'deep')
  }
  await sample('oblique')
  await verify('pier')
  for (const [view, title] of [
    ['page', 'side'],
    ['deep', 'perspective'],
    ['pier', 'oblique'],
  ]) {
    await sample('turn to ' + title, 45, 40, true)
    if (view !== 'pier') await sample(title)
    else await page.evaluate(() => window.measure(45, 1))
    await verify(view)
  }
  report()
} finally {
  await browser.close()
}
