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
