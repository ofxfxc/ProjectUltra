/** @file 构建工具使用的单页输出策略。运行时和引擎不依赖 Node，只有显式选用内联压缩时才附带解码器。 */
import { parseArgs } from 'node:util'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { gzipSync, gunzipSync, brotliCompressSync, brotliDecompressSync, constants } from 'node:zlib'

const str = { type: 'string' }
const flag = { type: 'boolean' }

/** @brief 读取可组合的构建开关。未知开关或拼写错误直接报错，避免发布结果与预期不一致。 */
export function outputOptions(args, editions = ['game']) {
  const { values: o } = parseArgs({
    args,
    options: {
      serve: flag,
      validate: flag,
      report: flag,
      minify: str,
      inline: str,
      precompress: str,
      outdir: str,
      edition: str,
      shaking: str,
    },
  })
  const allowed = {
    minify: ['full', 'safe', 'off'],
    inline: ['plain', 'gzip', 'auto'],
    precompress: ['none', 'gzip', 'br', 'both'],
    shaking: ['on', 'off'],
    edition: editions,
  }
  for (const [name, options] of Object.entries(allowed)) {
    if (o[name] !== undefined && !options.includes(o[name]))
      throw Error('--' + name + ' 可选值为 ' + options.join(' / '))
  }
  if (o.outdir !== undefined && !o.outdir.trim()) throw Error('--outdir 不能为空')
  if ((o.serve || o.validate) && Object.keys(o).length > 1)
    throw Error('--serve 和 --validate 只能单独使用')
  return { minify: 'full', inline: 'plain', precompress: 'none', outdir: '.', shaking: 'on', ...o }
}

/** @brief safe 保留类名和函数名。调试版一律保留未压缩语句和变量名。 */
export function optimization(options, debug = false) {
  const level = debug ? 'off' : options.minify
  return {
    treeShaking: options.shaking === 'on',
    minify: level === 'full',
    ...(level === 'safe' ? { minifySyntax: true, minifyWhitespace: true, keepNames: true } : {}),
    metafile: !!options.report,
  }
}

function pack(source, format) {
  const gzip = format === 'gzip'
  const compressed = gzip
    ? gzipSync(source, { level: 9 })
    : brotliCompressSync(source, {
        params: {
          [constants.BROTLI_PARAM_QUALITY]: 9,
          [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_TEXT,
        },
      })
  const unpacked = gzip ? gunzipSync(compressed) : brotliDecompressSync(compressed)
  if (!source.equals(unpacked)) throw Error(format + ' 压缩后的内容校验失败')
  return compressed
}

// 这个函数会以源码形式内联。不能捕获任何外部变量，不能依赖网络、模块或解码服务。
async function boot(data) {
  try {
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0))
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
    const script = document.createElement('script')
    script.textContent = await new Response(stream).text()
    document.body.appendChild(script)
    script.remove()
  } catch (error) {
    const message = document.createElement('p')
    message.setAttribute('role', 'alert')
    message.textContent =
      '无法解压游戏。请用新版浏览器或普通单页。 / Unable to unpack the game. Use a recent browser or the plain HTML build. / 展開できません。最新版のブラウザか通常版をお使いください。'
    document.body.prepend(message)
    console.error(error)
  }
}

/** @brief 转义结束标签并选择是否将内联 IIFE 无损压缩。auto 会计算解码器和 Base64 的开销。 */
export function inlineScript(code, mode = 'plain') {
  const plain = '<script>' + code.replace(/<\/script/gi, (s) => '<\\/' + s.slice(2)) + '</script>'
  if (mode === 'plain') return plain
  const data = pack(Buffer.from(code), 'gzip').toString('base64')
  const compressed = '<script data-pack="gzip">(' + boot.toString() + ')("' + data + '")</script>'
  if (mode === 'auto' && Buffer.byteLength(plain) <= Buffer.byteLength(compressed)) return plain
  return compressed
}

/** @brief 每个版本单独统计体积和主要模块。旁路文件供配置了 Content-Encoding 的静态站点使用。 */
export async function emitPage(name, page, options, meta) {
  await mkdir(options.outdir, { recursive: true })
  const path = join(options.outdir, name)
  const raw = Buffer.from(page)
  const files = [[path, raw]]
  for (const [format, extension] of [
    ['gzip', 'gz'],
    ['br', 'br'],
  ]) {
    if (options.precompress === format || options.precompress === 'both')
      files.push([path + '.' + extension, pack(raw, format)])
  }
  const sizes = {}
  for (const [file, bytes] of files) {
    await writeFile(file, bytes)
    console.log('Built ' + file + ' (' + bytes.length + ' bytes)')
    sizes[file] = bytes.length
  }
  if (options.report) {
    const totals = new Map()
    for (const output of Object.values(meta?.outputs ?? {})) {
      for (const [file, { bytesInOutput }] of Object.entries(output.inputs))
        totals.set(file, (totals.get(file) ?? 0) + bytesInOutput)
    }
    const included = Object.fromEntries([...totals].sort((a, b) => b[1] - a[1]))
    const report = {
      sizes,
      inline: page.includes('<script data-pack="gzip">') ? 'gzip' : 'plain',
      included,
    }
    await writeFile(path + '.report.json', JSON.stringify(report, null, 2) + '\n')
  }
  return sizes
}
