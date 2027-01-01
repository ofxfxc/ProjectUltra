/** @file 将工具自己的脚本、样式、许可与一份纯 JSON 记录装成可断网使用的报告。 */
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

/** @brief 构建只缓存不含输入的模板。占位符一次展开，绝不二次解释记录里的文本。 */
export function localPage(
  base,
  { html = 'page.html', css = 'style.css', id = 'data', target = 'es2022' } = {},
) {
  const file = (name) => new URL(name, base)
  const text = (name) => readFile(file(name), 'utf8')
  let compiled
  async function compile() {
    const [page, style, license, bundle] = await Promise.all([
      text(html),
      text(css),
      readFile(new URL('../../LICENSE', import.meta.url), 'utf8'),
      build({
        entryPoints: [fileURLToPath(file('view.ts'))],
        bundle: true,
        minify: true,
        write: false,
        platform: 'browser',
        format: 'iife',
        target,
        charset: 'utf8',
        supported: { 'inline-script': true },
      }),
    ])
    const code = bundle.outputFiles[0].text.replaceAll('\r\n', '\n')
    if (/<\/script/i.test(code) || /<\/style/i.test(style) || !/^[a-z]+$/.test(id))
      throw Error('无效的页面模板')
    const hash = createHash('sha256').update(code).digest('base64')
    const parts = page.split('<!-- DATA -->')
    if (parts.length !== 2) throw Error('页面缺少唯一数据位置')
    const value = {
      SCRIPT_HASH: hash,
      '/* STYLE */': style,
      '<!-- LICENSE -->': license.replaceAll('&', '&amp;').replaceAll('<', '&lt;'),
      '<!-- SCRIPT -->': '<script>' + code + '</script>',
    }
    const [head, tail] = parts.map((p) =>
      p.replace(/SCRIPT_HASH|\/\* STYLE \*\/|<!-- (?:LICENSE|SCRIPT) -->/g, (key) => {
        if (!Object.hasOwn(value, key)) throw Error('页面模板有重复位置 ' + key)
        const text = value[key]
        delete value[key]
        return text
      }),
    )
    if (Object.keys(value).length) throw Error('页面模板缺少位置 ' + Object.keys(value).join(', '))
    return (json) =>
      head +
      '<script id="' +
      id +
      '" type="application/json">' +
      json.replaceAll('<', '\\u003c') +
      '</script>' +
      tail
  }
  return async (data) => (await (compiled ??= compile()))(JSON.stringify(data))
}
