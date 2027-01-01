/** @file 用到某个页面时才展开它。只处理打包时内嵌的两份可信文件。 */
import { inflateSync } from 'fflate'

export type Page = 'game' | 'maker'

/** @brief 分段读取同一个压缩流，避免小屏浏览器为整份档案分配多份字符串。 */
export function unpack(page: Page) {
  const slot = document.querySelector<HTMLScriptElement>('script[data-entry="' + page + '"]')
  if (!slot) throw Error(page)
  const { file, bytes, length } = JSON.parse(slot.textContent!) as {
    file: string
    bytes: number
    length: number
  }
  const packed = new Uint8Array(length)
  let offset = 0
  for (const part of document.querySelectorAll('script[data-file="' + page + '"]')) {
    const binary = atob(part.textContent!)
    for (let i = 0; i < binary.length; i++) packed[offset++] = binary.charCodeAt(i)
  }
  if (offset !== length) throw Error(file)
  const data = inflateSync(packed, { out: new Uint8Array(bytes) })
  if (data.length !== bytes) throw Error(file)
  return { file, data }
}

/** @brief 单独下载游戏或编辑器。编辑器的作品草稿由编辑器自己导出。 */
export function save(file: string, data: Uint8Array<ArrayBuffer>) {
  const url = URL.createObjectURL(new Blob([data], { type: 'text/html;charset=utf-8' }))
  const link = document.createElement('a')
  link.download = file
  link.href = url
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
