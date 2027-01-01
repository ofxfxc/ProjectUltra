/** @file 测试本次构建的独立程序。窗口检查只读名称和进程状态。 */
import assert from 'node:assert/strict'
import { execFile, spawn } from 'node:child_process'
import { once } from 'node:events'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { setTimeout as tick } from 'node:timers/promises'
const exec = promisify(execFile)

/** @brief Windows 从刚启动的进程取标题，Linux 需要在测试用 X11 会话里运行。 */
export async function launch(path, title, env) {
  if (process.platform === 'win32') {
    const { stdout } = await exec(
      'pwsh',
      [
        '-NoProfile',
        '-NonInteractive',
        '-File',
        join(import.meta.dirname, 'windows.ps1'),
        '-Executable',
        path,
        '-GameTitle',
        title,
      ],
      { timeout: 110_000, env },
    )
    console.log(stdout.trim())
    return
  }
  const app = spawn(path, [], { stdio: 'inherit', env, timeout: 70_000 })
  const closed = once(app, 'close')
  try {
    let opened = false
    for (let n = 0; n < 120; n++) {
      if (app.exitCode !== null || app.signalCode !== null) break
      const { stdout } = await exec('xwininfo', ['-root', '-tree'], { env, timeout: 3000 })
      if (stdout.includes('"' + title + '"')) {
        opened = true
        break
      }
      await tick(250)
    }
    assert.ok(opened, '没有看到桌面程序窗口，请检查 X11 会话和运行时依赖')
    await tick(800)
    await exec(path, [], { env, timeout: 18000 })
    assert.equal(app.exitCode, null)
    assert.equal(app.signalCode, null)
    console.log('PASS packaged window and single instance')
  } finally {
    if (app.exitCode === null && app.signalCode === null) app.kill()
    await closed
  }
}
