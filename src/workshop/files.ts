/** @file 工作台本地数据交换，文件内容不参与脚本编译。 */
export function downloadJSON(name: string, data: unknown, pretty = false) {
  const body = JSON.stringify(data, null, pretty ? 2 : 0)
  const url = URL.createObjectURL(new Blob([body], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

/** @brief 限制单个输入文件大小，接受编辑器写入的 UTF-8 BOM。 */
export async function readJSON(file?: File): Promise<unknown> {
  if (!file || file.size > 2 * 1024 * 1024) throw RangeError('文件无效或超过 2 MiB')
  return JSON.parse((await file.text()).replace(/^\uFEFF/, ''))
}
