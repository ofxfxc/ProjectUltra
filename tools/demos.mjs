/** @file 将工作台导出的 JSON 登记为无伤示范。只在全部输入通过后替换登记表。 */
import { mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { format, resolveConfig } from 'prettier'
import { reviewWave } from '../src/author/index.ts'
import { project } from '../src/example/project.ts'

const target = 'src/example/demos.json'
const key = (clip) => JSON.stringify([clip.project, clip.encounter, clip.wave])

/** @brief 同一波只允许一份示范。不得信任上传文件中的命中次数和结束帧。 */
export function verifyDemos(game, data) {
  if (!Array.isArray(data)) throw TypeError('示范登记表需要数组')
  const seen = new Set()
  return data.map((clip) => {
    const review = reviewWave(game, clip)
    const { tape, actual } = review
    const name = tape.encounter + ' / ' + (tape.wave + 1)
    if (seen.has(key(tape))) throw Error(name + ' 有多份示范')
    seen.add(key(tape))
    if (!review.verified) throw Error(name + ' 回放结果与当前项目不同')
    if (!review.complete) throw Error(name + ' 录像未覆盖完整波次')
    if (actual.hits) throw Error(name + ' 记录了 ' + actual.hits + ' 次受击')
    return tape
  })
}

/** @brief 逐个导入 JSON，仅更换指定的遭遇和波次，清除未声明字段。 */
export async function installDemos(files, destination = target) {
  if (!files.length) throw Error('请提供工作台导出的回放文件。用法 npm run demo -- wave.json')
  const clips = []
  for (const path of files) {
    const data = await readFile(path)
    if (data.byteLength > 2 * 1024 * 1024) throw RangeError(path + ' 大于 2 MiB')
    clips.push(JSON.parse(data.toString('utf8')))
  }
  const existing = JSON.parse(await readFile(destination, 'utf8'))
  const entries = new Map(existing.map((t) => [key(t), t]))
  for (const tape of verifyDemos(project, clips)) entries.set(key(tape), tape)
  const next = verifyDemos(project, Array.from(entries.values()))
  const config = await resolveConfig(target)
  const contents = await format(JSON.stringify(next), { ...config, parser: 'json' })
  const folder = await mkdtemp(destination + '.tmp-')
  const temporary = join(folder, 'demos.json')
  try {
    await writeFile(temporary, contents, { flag: 'wx' })
    await rename(temporary, destination)
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
  console.log('已登记 ' + clips.length + ' 份无伤回放，共 ' + next.length + ' 份。')
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href)
  await installDemos(process.argv.slice(2))
