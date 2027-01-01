/** @file 检查词条、插值变量和内容中的翻译引用。 */
import type { Catalog } from '../engine/i18n.ts'
const tokenPattern = /\{[\w.-]+(?::[^{}]*)?\}/g

export function tags(entry: string) {
  return (entry.match(tokenPattern) ?? [])
    .map((t) => t.replace(/^\{bind:([\w.-]+)=[^{}\r\n]+\}$/, 'bind:$1'))
    .sort()
    .join('\n')
}

/** @brief 对发行模板执行严格的全语种校验。库用户可按需依靠备选语言。 */
export function checkCatalogs(
  packs: Readonly<Record<string, Catalog>>,
  content: unknown,
  langs: readonly string[] = ['zh-CN', 'en', 'ja'],
  hasVoice?: (id: number) => boolean,
) {
  const issues: string[] = []
  const known = new Set<string>()
  function checkTags(value: unknown, path: string) {
    if (!hasVoice || typeof value !== 'string' || !value.includes('{voice:')) return
    const reported = new Set<string>()
    for (const [, tag] of value.matchAll(/\{voice:([^{}]*)\}/g)) {
      if (tag === 'off' || reported.has(tag)) continue
      const n = Number(tag)
      if (!/^\d+$/.test(tag) || !Number.isSafeInteger(n))
        issues.push(path + ' 无效声线 {voice:' + tag + '}')
      else if (!hasVoice(n)) issues.push(path + ' 未注册声线 ' + tag)
      reported.add(tag)
    }
  }
  for (const [group, pack] of Object.entries(packs)) {
    if (hasVoice) {
      for (const [locale, entries] of Object.entries(pack))
        for (const [key, value] of Object.entries(entries)) {
          const path = group + '.' + locale + '.' + key
          if (value && typeof value === 'object')
            for (const [form, text] of Object.entries(value)) checkTags(text, path + '.' + form)
          else checkTags(value, path)
        }
    }
    if (!langs.length) {
      for (const entries of Object.values(pack)) for (const key of Object.keys(entries)) known.add(key)
      continue
    }
    const base = pack[langs[0]]
    if (!base) {
      issues.push(group + ' 缺少 ' + langs[0])
      continue
    }
    for (const key of Object.keys(base)) known.add(key)
    for (const lang of langs) {
      const other = pack[lang]
      if (!other) {
        issues.push(group + ' 缺少 ' + lang)
        continue
      }
      for (const key of new Set([...Object.keys(base), ...Object.keys(other)])) {
        const ref = base[key],
          value = other[key]
        const path = group + '/' + lang + ' ' + key
        if (!Object.hasOwn(base, key)) issues.push(path + ' 没有对应的基础词条')
        else if (!Object.hasOwn(other, key) || !value) issues.push(path + ' 缺少译文')
        else if (typeof ref === 'string' && typeof value === 'string') {
          if (tags(ref) !== tags(value)) issues.push(path + ' 的变量或控制标记不匹配')
        } else if (typeof ref === 'string' || typeof value === 'string' || !value.other || !ref.other)
          issues.push(path + ' 复数类别不完整')
        else
          for (const variant of Object.values(value))
            if (typeof variant !== 'string' || tags(variant) !== tags(ref.other))
              issues.push(path + ' 复数变量不匹配')
      }
    }
  }
  const seen = new Set<object>()
  function walk(node: unknown, path: string) {
    checkTags(node, path)
    if (typeof node === 'string' && /^@[\w.-]+$/.test(node) && !known.has(node.slice(1)))
      issues.push(path + ' 未定义 ' + node)
    if (node && typeof node === 'object' && !seen.has(node) && !ArrayBuffer.isView(node)) {
      seen.add(node)
      for (const [k, v] of Object.entries(node)) if (k !== 'locales') walk(v, path + '.' + k)
    }
  }
  walk(content, 'project')
  return issues
}
