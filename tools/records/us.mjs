/** @file 美国版权局 Circular 61 非保密源程序样本的本地核对工具。不会申报或代表作者确定权利。 */
import { mkdir, lstat, mkdtemp, writeFile, readFile } from 'node:fs/promises'
import { gather } from './files.mjs'
import { printSource } from './print.mjs'
import { sourcePages, ranges } from './pages.mjs'
import { compareRevision, selectRevisions } from './revisions.mjs'
const values = new Map()
for (const arg of process.argv.slice(2)) {
  const m = arg.match(/^--(name|from)=(.+)$/u)
  if (!m || values.has(m[1]))
    throw Error('用法 npm run records:us -- --name="ProjectUltra Game Engine" --from=v0.16.0')
  values.set(m[1], m[2])
}
const name = (values.get('name') ?? 'ProjectUltra Game Engine').trim()
if (!name || name.length > 64 || /[\p{Cc}\p{Cf}\p{Cs}]/u.test(name)) throw Error('请核对程序名称')
const { info, sheets } = await gather()
const title = name + ' V' + info.version
const layout = sourcePages(sheets, Infinity)
const { entries: all } = layout
const primary = all.length <= 50 ? all : [...all.slice(0, 25), ...all.slice(-25)]
const ref = values.get('from')
const change = ref ? compareRevision(ref, info.revision) : undefined
const extra = change && selectRevisions(all, change.changes)
const chosen = new Set(extra?.selection)
const alternate = all.filter((row) => chosen.has(row.original))
const notices = []
for (const page of all)
  for (const { path, line, text } of page.lines)
    if (/copyright|©|著作权|版权所有/i.test(text)) notices.push({ path, line, page: page.original })
const summary = {
  format: 'ultra.us-source-review/1',
  title,
  ...info,
  programFiles: sheets.length,
  lines: layout.total,
  nonempty: layout.nonempty,
  totalPages: layout.pages,
  pages: primary.map(ranges),
  noticeCandidates: notices,
  ...(extra
    ? {
        comparison: {
          from: ref,
          base: change.base,
          changedPages: extra.locations,
          selection: extra.selection,
        },
      }
    : {}),
}
await mkdir('dist', { recursive: true })
if (!(await lstat('dist')).isDirectory()) throw Error('dist 不能是符号链接')
const dir = await mkdtemp('dist/records-us-' + info.version + '-')
const write = (path, value) => writeFile(dir + '/' + path, value, { flag: 'wx' })
await write('source.html', printSource(title, { entries: primary }, 'en'))
if (alternate.length) await write('revisions.html', printSource(title, { entries: alternate }, 'en'))
await write('manifest.json', JSON.stringify(summary, null, 2) + '\n')
await write('LICENSE.txt', await readFile('LICENSE'))
await write('SHA256SUMS', info.files.map((f) => f.sha256 + '  ' + f.path + '\n').join(''))
await write(
  'readme.txt',
  [
    title + '  ·  Private source review',
    'U.S. Copyright Office, Circular 61  https://www.copyright.gov/circs/circ61.pdf',
    'Registration portal  https://www.copyright.gov/registration/',
    'AI guidance  https://www.copyright.gov/ai/',
    '',
    '以下为非保密程序内部核对材料。使用者须自行核定权利人、首次发表、既有材料、注册记录、人类创作和 AI 辅助范围。请勿整包提交。',
    '程序范围为引擎五个模块。编辑器、游戏、图像、屏幕画面、配乐、第三方依赖和文档需按实际情况另行评估。',
    'A4 纵向打印，比例 100%，取消浏览器页眉页脚与额外边距。逐页核对长行显示、源文件顺序和目标版本。',
    'source.html    ' +
      (all.length <= 50
        ? '含全部程序。申请时说明提交全部。'
        : '首尾各 25 页。目录顺序见 manifest.json，确认选择有代表性。'),
    ...(extra
      ? [
          '比较基线    ' + ref + ' · ' + change.base,
          '含新增或替换的非空代码、注释等行的页数    ' + extra.locations.length,
          alternate.length
            ? 'revisions.html    从不同位置选取 50 张含变更行的页面，供修订版对照。'
            : '没有 50 张含变更行的独立页面，未生成修订版样本。请对照实际变更咨询版权局。',
          'comparison.changedPages 记录全部命中页及其文件区间。selection 记录候选页号。Git 差异包含格式调整，不能判定人类贡献和作品独创性。',
        ]
      : ['需要检查旧版时，用含有本地版本历史的同一源码，附加 --from=版本标签 或完整提交号重新生成。']),
    '先前版本、已发表或登记的材料、他人所有的代码等应逐项区分。修订遍布全程序时核对首尾页，修订未落在首尾页时核对含修订内容的 50 页。请按指南选择适用路径。',
    'LICENSE.txt 复制仓库原声明。另查源码本身有无版权声明页，存在时一并准备。noticeCandidates 仅按关键字提示。',
    '程序与游戏视听内容权利人、发表方式、发表时间不同会影响能否一件申请。程序含商业秘密时请按专门规则另行处理。',
    '此工具不会遮盖秘密、生成作者身份、签名、上传或缴费。',
    '',
  ].join('\n'),
)
console.log(dir)
console.log(
  title,
  '·',
  all.length,
  'pages ·',
  primary.length,
  'selected ·',
  extra?.locations.length ?? '—',
  'with edits ·',
  alternate.length,
  'revision candidates',
)
