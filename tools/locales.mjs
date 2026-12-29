/** @file 检查发行模板中的词条、插值变量和剧本引用。 */
const tokenPattern = /\{[\w.-]+(?::[^{}]*)?\}/g

function tags(entry) {
  return (entry.match(tokenPattern) ?? []).sort().join('\n')
}

/** @brief 对发行模板执行严格的全语种校验。库用户可按需依靠备选语言。 */
export function checkCatalogs(packs, content, langs = ['zh-CN', 'en', 'ja']) {
  const issues = []
  const known = new Set()
  for (const [group, pack] of Object.entries(packs)) {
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
            if (tags(variant) !== tags(ref.other)) issues.push(path + ' 复数变量不匹配')
      }
    }
  }
  const seen = new Set()
  function walk(node, path) {
    if (typeof node === 'string' && /^@[\w.-]+$/.test(node) && !known.has(node.slice(1)))
      issues.push(path + ' 未定义 ' + node)
    if (node && typeof node === 'object' && !seen.has(node)) {
      seen.add(node)
      for (const [k, v] of Object.entries(node)) if (k !== 'locales') walk(v, path + '.' + k)
    }
  }
  walk(content, 'project')
  return issues
}
