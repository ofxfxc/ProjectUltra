/** @file 检查实际离线浏览器内的字体解码、控件后备字体和随附许可。 */
import assert from 'node:assert/strict'

/** @brief 系统字体可能只含拉丁字符，界面不能只给主画布提供中日文字形。 */
export async function checkFonts(page, selectors) {
  const { loaded, missing, licensed } = await page.evaluate(async (items) => {
    const loaded = await document.fonts.load('16px UltraPixel', '星灯码头・星灯りの波止場')
    const missing = items.filter((selector) => {
      const element = document.querySelector(selector)
      return !element || !getComputedStyle(element).fontFamily.includes('UltraPixel')
    })
    const licensed = Array.from(document.childNodes).some(
      (node) => node.nodeType === Node.COMMENT_NODE && node.nodeValue.includes('SIL OPEN FONT LICENSE'),
    )
    return { loaded: loaded.some((font) => font.status === 'loaded'), missing, licensed }
  }, selectors)
  assert.ok(loaded, '无法解码内嵌字体')
  assert.deepEqual(missing, [], '这些控件缺少后备字体')
  assert.ok(licensed, '缺少上游字体许可')
}
