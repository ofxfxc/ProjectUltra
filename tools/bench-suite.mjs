/** @file 独立进程串行复测。每组成功就写入一份 JSON，并汇总各轮原始统计。 */
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, writeFile, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { availableParallelism, cpus } from 'node:os'
import { parseArgs } from 'node:util'
import { csv } from '../src/maker/publish/csv.ts'

const { values: v } = parseArgs({
  options: {
    rounds: { type: 'string', default: '3' },
    game: { type: 'string', default: 'index.html' },
    world: { type: 'string', default: 'tidefold.html' },
    out: { type: 'string', default: 'dist' },
    help: { type: 'boolean', short: 'h' },
  },
})
if (v.help) {
  console.log(
    'npm run bench:suite -- [--rounds=3] [--out=dist] [--game=index.html] [--world=tidefold.html]',
  )
  process.exit(0)
}
if (!/^(?:[1-9]|1[0-9]|20)$/.test(v.rounds)) throw Error('--rounds 需要 1 至 20 的整数')
const sha = async (path) =>
  createHash('sha256')
    .update(await readFile(path))
    .digest('hex')
const info = {
  format: 'ultra.bench/1',
  version: JSON.parse(await readFile('package.json', 'utf8')).version,
  node: process.version,
  platform: process.platform,
  arch: process.arch,
  cpu: cpus()[0]?.model,
  parallelism: availableParallelism(),
  rounds: Number(v.rounds),
  game: await sha(v.game),
  world: await sha(v.world),
}
await mkdir(v.out, { recursive: true })
const dir = await mkdtemp(join(v.out, 'bench-'))
console.log(dir)
const save = (name, data) => writeFile(join(dir, name), data, { flag: 'wx' })
const json = (name, value) => save(name + '.json', JSON.stringify(value, null, 2) + '\n')
await json('environment', info)
const jobs = [
  ['game', 'bench-game', v.game],
  ['world', 'bench-world', v.world],
  ['arena', 'bench-browser', '2048', '4096', '8192', '16384'],
  ['plain', 'bench-browser', '--plain', '4096'],
  ['physics', 'bench'],
  ['events', 'bench-events'],
  ['navigation', 'bench-navigation'],
]
const rows = []
for (let round = 1; round <= info.rounds; round++) {
  for (const [name, command, ...args] of jobs) {
    console.log(round + '/' + info.rounds + ' · ' + name)
    const raw = execFileSync(process.execPath, ['tools/' + command + '.mjs', '--json', ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'inherit'],
    })
    const { rows: stats, ...meta } = JSON.parse(raw)
    if (!stats.length) throw Error('缺少测量结果 · ' + name)
    await json(name + '-' + round, { ...meta, rows: stats })
    for (const s of stats) {
      const { js50, js95, js99, ...values } = s
      rows.push({
        release: info.version,
        round,
        group: name,
        ...meta,
        ...(js50 !== undefined && { p50Ms: js50, p95Ms: js95, p99Ms: js99 }),
        ...values,
      })
    }
  }
  if ((await sha(v.game)) !== info.game || (await sha(v.world)) !== info.world)
    throw Error('运行期间玩家文件发生了变化，请在固定构建上复测')
}
const columns = [...new Set(rows.flatMap(Object.keys))]
await save('runs.csv', csv([columns, ...rows.map((r) => columns.map((k) => String(r[k] ?? '')))]))
console.log(dir + '/runs.csv · ' + rows.length)
