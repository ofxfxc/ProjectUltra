/** @file 本地交付清单。工作记录与接洽草稿分别生成，导出的表格对公式前缀做文本处理。 */
import { csv } from '../../src/maker/publish/csv.ts'
import { strToU8, zipSync, type Zippable } from 'fflate'
import { examples, price, totals } from './budget.ts'
import { brief, summary } from './brief.ts'
import { list, load } from './plan.ts'
import { states, type Plan } from './profile.ts'
import { sources, checkedOn } from './sources.ts'
import { groups } from './tasks.ts'
export const json = (plan: Plan) => JSON.stringify(load(plan), null, 2) + '\n'
/** @brief 只导出选中地区和渠道涉及的事项。不读取游戏、合同或审核账号。 */
export function pack(raw: Plan) {
  const plan = load(raw)
  const rows = list(plan.profile)
  const checklist = csv([
    ['材料进度', '阶段', '事项', '办理方法', '核对材料', '内部索引', '参考入口', '编号'],
    ...rows.map((t) => {
      const e = plan.entries[t.id]
      return [
        states[e?.state ?? 'todo'],
        groups[t.section],
        t.title,
        t.details,
        t.record,
        e?.note || '',
        t.links.map((k) => sources[k][1]).join('  '),
        t.id,
      ]
    }),
  ])
  const fees = csv([
    ['项目', '件数', '每件类别', '每件本类项目数', '币种', '小计', '适用条件', '官网'],
    ...plan.budget.map((q) => {
      const e = examples[q.type]
      return [
        e.label,
        String(q.count),
        q.type === 'us' ? String(q.classes) : q.type === 'cn' ? '1' : '',
        q.type === 'cn' ? String(q.items) : '',
        e.unit,
        String(price(q)),
        e.basis,
        sources[e.source][1],
      ]
    }),
  ])
  const { CNY, USD } = totals(plan.budget)
  const links = new Set([
    ...rows.flatMap((t) => t.links),
    ...plan.budget.map((q) => examples[q.type].source),
  ])
  const references = csv([
    ['名称', '官方入口或项目许可', '核对日期'],
    ...Array.from(links, (k) => [...sources[k], checkedOn]),
  ])
  const guide = [
    '发行准备记录　/　仅供内部使用',
    '',
    (plan.name || '未命名版本') + '　' + plan.version,
    summary(plan),
    '事项 ' + rows.length + ' 项。自填的材料状态不代表获得授权、批准或平台审核通过。',
    plan.budget.length
      ? '所选费用试算合计　人民币 ' + CNY + ' 元　/　美元 ' + USD + ' 元'
      : '未选择费用试算项目。',
    '试算按 ' + checkedOn + ' 核对的部分费用。价格、资格和实际要求以办理时主管部门与商店为准。',
    '',
    'plan.json 可在同一版本准备页重新打开。不要编辑 JSON 里的标识来沿用其他产品的核对结果。',
    '办理清单及费用 CSV 请以 UTF-8 打开。索引栏仅供内部使用。不要整包上传。',
    '联系提纲是未发送的中英文草稿。核实范围、填写事实，删除说明和无关段落后再自行决定是否发送。',
    '',
  ].join('\n')
  const values: Record<string, string> = {
    '00-说明.txt': guide,
    'plan.json': json(plan),
    '01-办理清单.csv': checklist,
    '02-费用试算.csv': fees,
    '03-参考入口.csv': references,
    '04-联系提纲.txt': brief(plan),
  }
  const files: Zippable = Object.fromEntries(Object.entries(values).map(([f, v]) => [f, strToU8(v)]))
  return zipSync(files, { mtime: new Date(2000, 0, 1) })
}
