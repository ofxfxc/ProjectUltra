/** @file 所有单页和独立模板共用许可证及字体源文件。 */
import { readFile } from 'node:fs/promises'
export const fontPath = 'src/fonts/fusion-pixel-12px-proportional-zh_hans.otf.woff2'
export async function notices() {
  const paths = [
    'LICENSE',
    'src/fonts/OFL.txt',
    'src/fonts/LICENSES/ark-pixel/OFL.txt',
    'src/fonts/LICENSES/cubic-11/OFL.txt',
    'src/fonts/LICENSES/galmuri/LICENSE.txt',
  ]
  return (await Promise.all(paths.map((p) => readFile(p, 'utf8')))).join('\n').replace(/[ \t]+$/gm, '')
}

/** @brief 将字体和上游许可一起封入游戏或素材预览页，离线时不依赖系统已安装的中日文字体。 */
export async function embedFont(template, fontOverride) {
  if (!template.includes('ULTRA_FONT_DATA') || !template.includes('<!-- LICENSE -->'))
    throw new Error('缺少内嵌字体或许可占位符')
  const [font, license] = await Promise.all([fontOverride ?? readFile(fontPath, 'base64'), notices()])
  return template
    .replace('ULTRA_FONT_DATA', () => font)
    .replace('<!-- LICENSE -->', () => '<!--\n' + license + '-->')
}
