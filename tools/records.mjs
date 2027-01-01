/** @file 仅在本机生成引擎目录指纹和软著鉴别材料核对稿。不会上传、申报或写入发行包。 */
import { mkdir, lstat, mkdtemp, writeFile } from 'node:fs/promises'
import { gather } from './records/files.mjs'
import { sourcePages, ranges } from './records/pages.mjs'
import { printSource } from './records/print.mjs'

const [flag, extra] = process.argv.slice(2)
if (extra || (flag !== undefined && !flag.startsWith('--name=')))
  throw Error('用法 npm run records -- --name=软件全称')
const name = flag?.slice(7).trim() ?? 'ProjectUltra 游戏引擎'
if (!name || name.length > 64 || /[\p{Cc}\p{Cf}]/u.test(name))
  throw Error('请使用 1 至 64 个可见字符作为软件全称')
const { info, sheets } = await gather()
const title = name + ' V' + info.version
const source = sourcePages(sheets)
await mkdir('dist', { recursive: true })
if (!(await lstat('dist')).isDirectory()) throw Error('dist 不能是符号链接')
const dir = await mkdtemp('dist/records-' + info.version + '-')
const write = (file, data) => writeFile(dir + '/' + file, data, { flag: 'wx' })
const pages = source.entries.map(ranges)
const summary = {
  title,
  ...info,
  programFiles: sheets.length,
  lines: source.total,
  nonempty: source.nonempty,
  totalPages: source.pages,
  pages,
}
await write('manifest.json', JSON.stringify(summary, null, 2) + '\n')
await write('source.html', printSource(title, source))
await write('SHA256SUMS', info.files.map((f) => f.sha256 + '  ' + f.path + '\n').join(''))
await write(
  'readme.txt',
  [
    title + '  ·  本地核对稿',
    '',
    '此目录含源代码，请按权属和保密范围保管。程序不能判断原创性、申请资格或商用授权。',
    '仅收录五个库入口下的 TypeScript 实现。另列出语言包、配置和许可摘要。未打包示例游戏、编辑器、字体或 npm 依赖。',
    '模块顺序见 manifest.json 中的 entries。每个模块先 index.ts，后按路径排序。保留空行，统一换行符，不把空行计入每页行数。',
    '程序共 ' +
      sheets.length +
      ' 个文件、' +
      source.total +
      ' 行。连续排版 ' +
      source.pages +
      ' 页，打印稿 ' +
      pages.length +
      ' 页。',
    source.pages > 60
      ? '一般交存核对稿取前后各 30 页。第 31 页起对应原始分页末段。'
      : '本稿包含全部程序页。',
    '打开 source.html，用 A4 纵向、100% 比例、无额外页边距、关闭浏览器页眉页脚打印。核对长行和中文字体。',
    'manifest.json 的 pages 可逐页定位原文件和行号。SHA256SUMS 按磁盘原始字节计算，包括原换行符。',
    info.revision
      ? 'Git 基线 ' +
        info.revision.head +
        (info.revision.modified ? '，源文件或配置有未提交的变化。' : '，所列范围无已检测到的 Git 变更。')
      : '无 Git 基线。请另行核验来源、提交号和发布时间。',
    '核对真实版本、权利人、人类创作贡献、合法来源及开源许可。请另备符合当前登记机构要求的文档、申请信息与证明材料。',
    '中国版权保护中心 https://www.ccopyright.com.cn/index.php?optionid=1080',
    '',
  ].join('\n'),
)
console.log(dir)
console.log(
  name +
    ' V' +
    info.version +
    ' · ' +
    sheets.length +
    ' 个文件 · ' +
    source.total +
    ' 行 · 核对稿 ' +
    pages.length +
    ' 页',
)
