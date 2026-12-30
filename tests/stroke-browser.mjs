/** @file 对照触屏与仅发送 MouseEvent 的混合设备。每笔只能修改一次，撤销回到固定预设。 */
import assert from 'node:assert/strict'

export async function checkStrokes(page) {
  const cell = page.locator('[data-cell="0"]')
  const original = await cell.getAttribute('data-ink')
  await cell.tap()
  assert.equal(await cell.getAttribute('data-ink'), '.')
  await page.click('#undo')
  assert.equal(await cell.getAttribute('data-ink'), original)
  await page.locator('#matrix').scrollIntoViewIfNeeded()
  // 某些 Firefox 触屏环境不为实体鼠标派发 PointerEvent。模拟兼容流和中途失焦。
  await cell.evaluate((start) => {
    const mouse = (node, name) => {
      const { x, y, width, height } = node.getBoundingClientRect()
      node.dispatchEvent(
        new MouseEvent(name, {
          buttons: 1,
          bubbles: true,
          cancelable: true,
          clientX: x + width / 2,
          clientY: y + height / 2,
        }),
      )
    }
    mouse(start, 'mousedown')
    mouse(document.querySelector('[data-cell="3"]'), 'mousemove')
    window.dispatchEvent(new Event('blur'))
    mouse(document.querySelector('[data-cell="7"]'), 'mousemove')
  })
  const first = await page.locator('#matrix button').evaluateAll((nodes) =>
    nodes
      .slice(0, 8)
      .map((n) => n.dataset.ink)
      .join(''),
  )
  assert.equal(first, '....oooo')
  await page.click('#undo')
  assert.equal(await cell.getAttribute('data-ink'), original)
  assert.ok(await page.isVisible('#demo'))
  console.log('PASS 触摸单次落笔、仅鼠标输入的插值、失焦收笔与单步撤销')
}
