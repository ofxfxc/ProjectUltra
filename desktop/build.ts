/** @file 从明确选定的作品生成可独立启动的目录。仅在打包时使用 Electron 工具链。 */
import { parseArgs } from 'node:util'
import { join } from 'node:path'
import { targets } from './src/settings.ts'
const help = [
  'ProjectUltra · Desktop',
  'node desktop/build.ts (--web=game.zip | --html=game.html) --id=org.example.harbor --version=1.0.0 --target=win32-x64 --publisher="Example Studio"',
  '[--notice=版权说明] [--executable=Harbor] [--name=标题] [--icon=game.png] [--out=dist/desktop] [--runtime=运行时ZIP所在目录]',
  '目标 ' + targets.join(' · '),
  '只为有权使用并信任的玩家页面打包。默认下载固定版本的 Electron 并校验。不会签名、提交或上传。',
].join('\n')
async function main() {
  const string = { type: 'string' } as const
  const { values: v } = parseArgs({
    options: {
      html: string,
      web: string,
      name: string,
      id: string,
      executable: string,
      publisher: string,
      notice: string,
      version: string,
      target: string,
      icon: string,
      runtime: string,
      out: { type: 'string', default: 'dist/desktop' },
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (v.help) return console.log(help)
  const { id, target, version, out } = v
  if (!id || !target || !version || !out || !!v.web === !!v.html || v.runtime === '' || v.icon === '')
    throw Error(help)
  const { assemble } = await import('./src/assemble.ts').catch((error) => {
    if (error.code === 'ERR_MODULE_NOT_FOUND')
      throw Error(
        '请在仓库根目录运行 npm ci --prefix desktop --ignore-scripts ，或在独立工具目录执行 npm ci --ignore-scripts',
      )
    throw error
  })
  const { folder, info } = await assemble({ ...v, id, target, version, out })
  console.log('程序 ' + join(folder, info.entry))
  console.log('玩家页 SHA-256 ' + info.player)
  console.log('请完整保留 Game 目录，核对 build.json 和 SHA256SUMS。当前构建未签名。')
}
main().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
