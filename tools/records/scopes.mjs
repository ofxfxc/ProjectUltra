/** @file 登记核对的程序范围。只允许仓库内预先列出的入口，不跟随程序中的 import。 */
import { groups, modules } from '../modules.mjs'

/** @brief 程序、参考文件、默认名称和 Git 路径共用一个定义。 */
export function recordScope(id = 'engine') {
  if (id === 'engine')
    return {
      id,
      name: 'ProjectUltra 游戏引擎',
      usName: 'ProjectUltra Game Engine',
      folders: modules.map((key) => ({ key, api: groups[key][0], entry: 'index.ts' })),
      config: 'tsconfig.lib.json',
      prefix: '',
    }
  if (id === 'editor')
    return {
      id,
      name: 'ProjectUltra 一幕剧场',
      usName: 'ProjectUltra 一幕剧场',
      folders: [{ key: 'maker', api: '一幕剧场', entry: 'main.ts' }],
      config: 'tsconfig.json',
      prefix: 'editor-',
    }
  throw Error('请选择 --scope=engine 或 --scope=editor')
}

/** @brief 以位置区分需另核对的范例、内置图形和模板。分组不认定任何文件的权属。 */
export function editorArea(path) {
  const [folder] = path.slice('src/maker/'.length).split('/')
  if (folder === 'example.ts' || folder === 'examples') return 'examples'
  if (folder === 'art') return 'art'
  if (folder === 'defaults.ts' || folder === 'practice-team.ts') return 'defaults'
  if (folder.endsWith('.ts')) return 'entry'
  return folder
}

/** @brief 两种核对稿统一校验范围与名称。版本差异参数只用于美国稿。 */
export function recordOptions(args, us = false) {
  const fields = new Map()
  for (const arg of args) {
    const m = arg.match(/^--(name|scope|from)=(.+)$/u)
    if (!m || fields.has(m[1]) || (!us && m[1] === 'from'))
      throw Error(
        us
          ? '用法 npm run records:us -- --scope=engine --name="ProjectUltra Game Engine" --from=v0.17.0'
          : '用法 npm run records -- --scope=engine --name=软件全称',
      )
    fields.set(m[1], m[2])
  }
  const scope = recordScope(fields.get('scope'))
  const raw = fields.get('name') ?? (us ? scope.usName : scope.name)
  const name = raw.trim()
  if (!name || Array.from(name).length > 64 || /[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u.test(raw))
    throw Error('请使用 1 至 64 个可见字符作为软件全称')
  return { name, scope, from: fields.get('from') }
}

export const editorNotes = [
  '程序按 src/maker 下的 main.ts、其余 TypeScript 实现路径排序。只记录同目录下网页、样式、数据及仓库配置与许可的指纹。',
  '清单按文件位置标记 area。examples、art 和 defaults 含示例、作画工具、内置图形或模板。请逐项核对其中的文字、图像和代码，不据此推定作品归属。',
  '不展开共用引擎、起步工程、字体或依赖。页面和样式未排入程序稿。实际软件若需覆盖这些内容，先按申报边界重新核对。独立游戏和编辑器请分开评估。',
]
