/** @file 构建参数与桌面宿主共享的纯数据约束。窗口标题、可执行文件名和存档目录彼此独立。 */
export const targets = ['win32-x64', 'win32-arm64', 'linux-x64', 'linux-arm64'] as const
export type Target = (typeof targets)[number]
export interface Identity {
  id: string
  name: string
  version: string
  executable: string
}
const windowsDevice = /^(?:aux|con|prn|nul|com[0-9]|lpt[0-9])$/i
/** @brief 控制桌面标题和 Windows 发布者文字，避免换行及改变阅读顺序的控制符。 */
export function label(name: string, field: string) {
  if (
    typeof name !== 'string' ||
    !name ||
    name !== name.trim() ||
    name.length > 90 ||
    /[\p{Cc}\p{Zl}\p{Zp}\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/u.test(name)
  )
    throw Error(field + '须为单行，最多 90 个 UTF-16 单元')
  return name
}
/** @brief 只把应用 ID 用于路径。改标题、翻译或更新补丁时不应改变 ID。 */
export function identity(input: Identity): Identity {
  const { id, name, version, executable } = input
  if (
    typeof id !== 'string' ||
    id.length > 120 ||
    !/^([a-z][a-z0-9-]{0,38}\.)+[a-z][a-z0-9-]{0,38}$/.test(id) ||
    id.split('.').some((part) => part.endsWith('-') || windowsDevice.test(part))
  )
    throw Error('请使用固定应用 ID，例如 org.example.harbor。每段以小写英文字母开头。')
  if (
    typeof executable !== 'string' ||
    !/^[A-Za-z][A-Za-z0-9_-]{0,50}$/.test(executable) ||
    windowsDevice.test(executable) ||
    /^(electron|chrome-sandbox|chrome_crashpad_handler|resources|locales|swiftshader)$/i.test(executable)
  )
    throw Error('请给程序取一个英文文件名，可含数字、连字符和下划线')
  label(name, '作品名')
  if (
    typeof version !== 'string' ||
    !/^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(version) ||
    version.split('.').some((part) => Number(part) > 65535 || String(Number(part)) !== part)
  )
    throw Error('请使用三段式版本号，例如 1.0.0。每段为 0 到 65535')
  return { id, name, version, executable }
}
/** @brief 每份构建只选一个已支持的系统与架构。 */
export function target(value: string): Target {
  const tag = targets.find((t) => t === value)
  if (!tag) throw Error('请选择 --target=' + targets.join(' 或 '))
  return tag
}
