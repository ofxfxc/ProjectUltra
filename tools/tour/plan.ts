/** @file 可带走的试玩路线。仅描述按键、页内按钮与可见状态，不接受任意脚本。 */
export const tourVersion = 'ultra.tour/1'
/** @brief 除默认控制以外，录制者需要逐项开启的字母和数字位置。 */
export const optionalKeys = [
  'B',
  'E',
  'F',
  'G',
  'H',
  'I',
  'J',
  'K',
  'L',
  'N',
  'O',
  'Q',
  'R',
  'T',
  'U',
  'Y',
  '0',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
] as const
export const keys = [
  'Up',
  'Down',
  'Left',
  'Right',
  'Z',
  'X',
  'C',
  'V',
  'Esc',
  'M',
  'P',
  'Enter',
  'Space',
  'Shift',
  '[',
  ']',
  'W',
  'A',
  'S',
  'D',
  'Backspace',
  'NumpadEnter',
  'ShiftRight',
  ...optionalKeys,
] as const
export type Key = (typeof keys)[number]
export const buttons = ['menu', 'save', 'load'] as const
export type Button = (typeof buttons)[number]
export const fields = [
  'stage',
  'state',
  'room',
  'shop',
  'line',
  'nearby',
  'camera',
  'moving',
  'activity',
  'page',
  'focus',
  'paused',
  'language',
] as const
/** @brief 全部取自网页已有的状态标记。没有的字段读作空字符串。 */
export type Visible = Record<(typeof fields)[number], string>
export type Expect = Partial<Visible>

/** @brief 先点击或按键，推进指定帧数，检测结果并按需截图。默认每步结束时松开按键。 */
export interface Step {
  keys?: Key[]
  /** @brief 从上一步持续按住的键。必须同时出现在两步 keys 中，不再触发按下沿。 */
  carry?: Key[]
  button?: Button
  /** @brief 固定步数，默认 1。等待条件时用 limit 替代。 */
  frames?: number
  /** @brief 至少运行一帧。满足所有条件后停止推进，不强行改写游戏状态。 */
  until?: Expect
  limit?: number
  expect?: Expect
  /** @brief 第一帧开始新章节。 */
  chapter?: string
  /** @brief 末帧的截图标题和可选注释。 */
  shot?: string
  note?: string
}
export interface Tour {
  format: typeof tourVersion
  title: string
  locale: string
  steps: Step[]
  /** @brief 锁定待验收的玩家网页。省略时可以复用在同一作品的不同构建。 */
  sha256?: string
}

export const maxSteps = 5000
export const maxShots = 300
export const maxFrames = 60 * 60 * 30
export const waitLimit = 600
export const duration = (s: Step) => (s.until ? (s.limit ?? waitLimit) : (s.frames ?? 1))

function fail(path: string, problem: string): never {
  throw new Error(path + ' · ' + problem)
}
function table(raw: unknown, path: string, names: readonly string[]) {
  if (
    typeof raw !== 'object' ||
    !raw ||
    Array.isArray(raw) ||
    ![null, Object.prototype].includes(Object.getPrototypeOf(raw))
  )
    fail(path, '需要对象')
  for (const key of Object.keys(raw)) if (!names.includes(key)) fail(path + '.' + key, '不支持此字段')
  return raw as Record<string, unknown>
}
function text(s: unknown, path: string, size = 120, empty = false): string {
  if (
    typeof s !== 'string' ||
    s.length > size ||
    (!empty && !s.trim()) ||
    /[\u0000-\u001f\u007f\u2028-\u202e\u2066-\u2069]/.test(s)
  )
    fail(path, '请填写一行文字，最多 ' + size + ' 个字符')
  return s
}
function check(value: unknown, path: string): Expect {
  const pairs = Object.entries(table(value, path, fields))
  if (!pairs.length) fail(path, '请指定要比对的状态')
  return Object.fromEntries(pairs.map(([k, v]) => [k, text(v, path + '.' + k, 200, true)]))
}
function step(raw: unknown, i: number): Step {
  const path = 'steps[' + (i + 1) + ']'
  const s = table(raw, path, [
    'keys',
    'carry',
    'button',
    'frames',
    'until',
    'limit',
    'expect',
    'chapter',
    'shot',
    'note',
  ])
  const out: Step = {}
  for (const name of ['keys', 'carry'] as const) {
    const input = s[name]
    if (input === undefined) continue
    const at = path + '.' + name
    if (!Array.isArray(input) || input.length > keys.length) fail(at, '需要按键名数组')
    const list: Key[] = []
    for (const k of input) {
      if (!keys.includes(k) || list.includes(k)) fail(at, '不支持或重复的按键')
      list.push(k)
    }
    out[name] = list
  }
  if (s.button !== undefined) {
    if (!buttons.includes(s.button as Button) || out.keys?.length)
      fail(path + '.button', '请单独操作页内按钮')
    out.button = s.button as Button
  }
  for (const name of ['frames', 'limit'] as const)
    if (s[name] !== undefined) {
      const n = s[name]
      if (typeof n !== 'number' || !Number.isSafeInteger(n) || n < 1 || n > maxFrames)
        fail(path + '.' + name, '需要正整数帧数')
      out[name] = n
    }
  if (s.until !== undefined) {
    if (out.frames) fail(path + '.frames', '等待条件应使用 limit')
    out.until = check(s.until, path + '.until')
  } else if (out.limit) fail(path + '.limit', '请添加 until 条件')
  if (s.expect !== undefined) out.expect = check(s.expect, path + '.expect')
  if (s.chapter !== undefined) out.chapter = text(s.chapter, path + '.chapter')
  if (s.shot !== undefined) out.shot = text(s.shot, path + '.shot')
  if (s.note !== undefined) {
    if (!out.shot) fail(path + '.note', '注释需要对应截图')
    out.note = text(s.note, path + '.note', 600)
  }
  return out
}

/** @brief 脚本与语言表沿用同一种语言标签格式。 */
export function validLocale(locale: string) {
  return locale.length <= 48 && /^[a-zA-Z]{2,8}(?:-[a-zA-Z0-9]{1,8})*$/.test(locale)
}

/** @brief 完成字节读取后，在启动浏览器前校验整条路线及最坏时长。诊断从第 1 步编号。 */
export function readTour(raw: unknown): Tour {
  const r = table(raw, 'tour', ['format', 'title', 'locale', 'steps', 'sha256'])
  if (r.format !== tourVersion) fail('format', tourVersion)
  const locale = text(r.locale, 'locale', 48)
  if (!validLocale(locale)) fail('locale', '请填写语言标签')
  if (!Array.isArray(r.steps) || !r.steps.length || r.steps.length > maxSteps)
    fail('steps', '需要 1 至 5000 步')
  const result: Tour = {
    format: tourVersion,
    locale,
    title: text(r.title, 'title'),
    steps: Array.from(r.steps, step),
  }
  if (r.sha256 !== undefined) {
    if (typeof r.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(r.sha256))
      fail('sha256', '需要 64 位小写十六进制摘要')
    result.sha256 = r.sha256
  }
  const { steps } = result
  for (const [i, s] of steps.entries()) {
    if (s.carry?.some((k) => !s.keys?.includes(k) || !steps[i - 1]?.keys?.includes(k)))
      fail('steps[' + (i + 1) + '].carry', '持续按键需要同时出现在上一步和当前步的 keys 中')
  }
  if (steps.filter((s) => s.shot).length > maxShots) fail('shot', '每条路线最多保存 300 张截图')
  if (steps.reduce((n, s) => n + duration(s), 0) > maxFrames)
    fail('steps', '请将最长运行时间控制在 30 分钟内')
  return result
}

/** @brief 给出第一个偏离路线的位置和全部不符项。 */
export function difference(want: Expect | undefined, got: Visible) {
  return Object.entries(want ?? {}).flatMap(([k, v]) => {
    const actual = got[k as keyof Visible]
    return actual === v ? [] : [{ field: k, expected: v, actual }]
  })
}
