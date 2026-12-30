/** @file 工作台本地数据交换，文件内容不参与脚本编译。 */
export function downloadJSON(name: string, data: unknown, pretty = false) {
  const body = JSON.stringify(data, null, pretty ? 2 : 0)
  downloadFile(name + '.json', body, 'application/json')
}

/** @brief 用独立文件类型和明确的扩展名导出。 */
export function downloadFile(filename: string, body: string, type: string) {
  const url = URL.createObjectURL(new Blob([body], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

/** @brief 限制单个输入文件大小，接受编辑器写入的 UTF-8 BOM。 */
export async function readJSON(file?: File): Promise<unknown> {
  if (!file || file.size > 2 * 1024 * 1024) throw RangeError('文件无效或超过 2 MiB')
  return JSON.parse((await file.text()).replace(/^\uFEFF/, ''))
}
