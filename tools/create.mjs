import { scaffold } from './scaffold.mjs'

if (process.argv.length > 3)
  throw Error('路径中有空格时请使用引号，例如 npm run create -- "../My World"')
const target = process.argv[2] ?? 'my-game'
try {
  const dir = await scaffold(target)
  console.log(
    '已创建 ' + dir + '\n进入新目录后运行 npm install 和 npm run dev。使用 npm run build 生成离线单页。',
  )
} catch (error) {
  if (error.code !== 'EEXIST') throw error
  console.error('目标已存在，未覆盖任何文件。请选择新目录。')
  process.exitCode = 1
}
