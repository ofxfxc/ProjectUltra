/** @file 性能脚本共用的参数和输出。管道模式只在标准输出打印一条 JSON。 */
export const machine = process.argv.includes('--json')
export const args = process.argv.slice(2).filter((x) => x !== '--json')

/** @brief 弹量在创建场景前做格式检查。 */
export function counts(plain = false) {
  const raw = args.filter((x) => !(plain && x === '--plain'))
  const values = raw.length ? raw.map(Number) : [512, 2048, 4096]
  if (!values.every((x) => Number.isSafeInteger(x) && x > 0)) throw Error('弹量需要正整数')
  return values
}
/** @brief 通用结果包含运行环境、预热量、采样时长和每个场景的实际行。 */
export function log(title, rows, meta) {
  if (machine)
    return console.log(JSON.stringify({ runtime: 'node', version: process.version, ...meta, rows }))
  console.log(title)
  console.table(rows)
}
