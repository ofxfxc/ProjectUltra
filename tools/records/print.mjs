/** @file 本地离线样稿。页面使用 UTF-8 文本，打印样式适配纵向 A4。 */
const escape = (s) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

/** @brief 不执行被收录的代码，不连接网络。页脚列原始程序区间，完整映射在独立清单中。 */
export function printSource(title, source, locale = 'zh-CN') {
  const english = locale === 'en'
  const name = escape(title)
  const body = source.entries
    .map((p, i) => {
      const size = Math.min(14.4, Math.floor((707 / p.lines.length) * 10) / 10)
      const rows = p.lines
        .map(({ text }) => {
          // 对极长行单独调整字号，保留原始换行和空格。打印前仍须按本机字体逐页核对。
          const columns = Array.from(text).reduce(
            (n, c) => n + (c === '\t' ? 4 : c.charCodeAt(0) > 255 ? 2 : 1),
            0,
          )
          const font = Math.min(9.1, Math.floor(8040 / Math.max(1, columns)) / 10, size * 0.78)
          return `<div class="row" style="font-size:${font.toFixed(1)}pt">${escape(text)}</div>`
        })
        .join('')
      return `<section><header><strong>${name}</strong><span>${i + 1}</span></header>
      <main style="--stride:${size}pt">${rows}</main>
      <footer><span>${escape(p.lines[0].path)} · ${p.lines[0].line}</span><span>${english ? 'Source lines' : '源程序'} · ${p.start} – ${p.end}</span></footer></section>`
    })
    .join('\n')
  return `<!doctype html><html lang="${english ? 'en' : 'zh-CN'}"><meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline'">
    <meta name="viewport" content="width=device-width,initial-scale=1"><title>${name} · ${english ? 'Source review' : '源程序核对稿'}</title>
    <style>
    @page{size:A4 portrait;margin:0}
    *{box-sizing:border-box}
    body{margin:0;background:#eee;color:#141420;font-family:'Noto Sans CJK SC','Microsoft YaHei',sans-serif}
    section{width:210mm;height:296.8mm;background:white;margin:6mm auto;padding:12mm 15mm 10mm;display:flex;flex-direction:column}
    header,footer{display:flex;justify-content:space-between;align-items:center;gap:5mm}
    header{font-size:11pt;border-bottom:1pt solid #32475d;padding-bottom:2mm}
    main{margin:3mm 0}
    .row{font-family:'Liberation Mono',Consolas,'Noto Sans Mono CJK SC','Noto Sans CJK SC',monospace;line-height:var(--stride);height:var(--stride);white-space:pre;tab-size:4}
    footer{margin-top:auto;border-top:.5pt solid #8e939b;padding-top:1mm;color:#455160;font-size:8.5pt}
    @media print{body{background:white}section{margin:0;break-after:page}section:last-child{break-after:auto}}
    </style><body>${body}</body></html>\n`
}
