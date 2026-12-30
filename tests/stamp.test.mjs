/** @file 透明像素随局部坐标一起变换，各帧完全独立。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { Stamp } from '../src/maker/art/stamp.ts'
test('拼贴的窗口支持局部挖空且保持当前颜色', () => {
  const ink = new Stamp(6),
    sheet = { width: 12, height: 6, data: new Uint8Array(12 * 6 * 4) }
  ink.fillStyle = '#45aaff'
  ink.fillRect(0, 0, 6, 6)
  ink.save()
  ink.translate(5, 1)
  ink.scale(-1, 1)
  ink.clearRect(0, 0, 2, 3)
  assert.throws(() => ink.clearRect(1, 3, 2, 3), /bounds/)
  ink.fillRect(1, 1, 1, 1)
  ink.restore()
  ink.print(sheet, 0, 0)
  ink.print(sheet, 6, 0)
  const pixel = (x, y) => Array.from(sheet.data.slice((x + 12 * y) * 4, (x + 12 * y + 1) * 4))
  for (let y = 0; y < 6; y++)
    for (let x = 0; x < 12; x++) {
      const hole = (x === 3 || x === 4) && y >= 1 && y < 4 && !(x === 3 && y === 2)
      assert.deepEqual(pixel(x, y), hole || x >= 6 ? [0, 0, 0, 0] : [69, 170, 255, 255])
    }
})
