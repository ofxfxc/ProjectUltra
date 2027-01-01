/** @file 单页使用固定来源。存档跟随应用 ID 所在的用户目录，不跟随标题、安装路径或版本号改变。 */
export const scheme = 'ultra-game'
export const origin = scheme + '://player'
export const entry = origin + '/index.html'

/** @brief 游戏页面声明过的内联脚本按内容授权。Blob 仅用于页面内的插件和本地数据。 */
export function policy(hashes: readonly string[]) {
  if (
    !hashes.length ||
    hashes.length > 64 ||
    hashes.some((h) => typeof h !== 'string' || !/^[A-Za-z0-9+/]{43}=$/.test(h))
  )
    throw Error('脚本清单无效')
  const scripts = hashes.map((h) => "'sha256-" + h + "'").join(' ')
  return [
    "default-src 'none'",
    'script-src blob: ' + scripts,
    "style-src 'unsafe-inline'",
    'font-src data:',
    'img-src blob: data:',
    'media-src blob: data:',
    "connect-src 'none'",
    "worker-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ')
}

/** @brief 唯一的文档请求是内部入口。动态插件只能读取同一来源创建的对象 URL。 */
export function allowed(url: string, method: string, type: string) {
  if (method !== 'GET') return false
  if (type === 'mainFrame') return url === entry
  if (type === 'subFrame') return false
  if (url.startsWith('blob:' + origin + '/')) return true
  return url.startsWith('data:') && ['image', 'font', 'media'].includes(type)
}

/** @brief 手动存档走系统的另存为窗口。禁止其他下载、外来来源和可执行文件名。 */
export function backup(url: string, mime: string, name: string) {
  return (
    url.startsWith('blob:' + origin + '/') &&
    mime === 'application/json' &&
    /^Save-[a-z0-9_-]{1,58}-(?:current|\d{1,5})\.json$/i.test(name)
  )
}
