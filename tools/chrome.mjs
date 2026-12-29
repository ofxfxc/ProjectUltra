import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'

/** @brief 按显式配置、系统安装、Playwright 缓存的顺序定位浏览器。 */
export const executablePath =
  process.env.CHROME_PATH ||
  [
    '/usr/bin/chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium-browser',
    chromium.executablePath(),
  ].find(existsSync)

export async function openChrome() {
  if (!executablePath) throw new Error('请先安装 Chromium 或设置 CHROME_PATH。')
  return chromium.launch({ executablePath, headless: true })
}
