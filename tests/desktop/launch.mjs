/** @file 测试本次构建的独立程序。窗口检查只读名称、可见状态和所有者。 */
import assert from 'node:assert/strict'
import { execFile, spawn } from 'node:child_process'
import { once } from 'node:events'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { setTimeout as tick } from 'node:timers/promises'
const exec = promisify(execFile)

/** @internal X11 会在文档载入前分配窗口和标题。只认本进程确实已映射的主窗口。 */
async function viewable(env, pid, title) {
  const options = { env: { ...env, LC_ALL: 'C.UTF-8' }, timeout: 3000 }
  const { stdout } = await exec('xwininfo', ['-root', '-tree'], options)
  for (const row of stdout.split('\n')) {
    const id = row.trimStart().match(/^(0x[0-9a-f]+) /i)?.[1]
    if (!id || !row.trimStart().startsWith(id + ' "' + title + '":')) continue
    try {
      const result = await exec('xwininfo', ['-id', id], options)
      if (!/Map State:\s+IsViewable\s*$/m.test(result.stdout)) continue
      const owner = await exec('xprop', ['-id', id, '-notype', '_NET_WM_PID'], options)
      if (owner.stdout.trim() === '_NET_WM_PID = ' + pid) return id
    } catch (e) {
      // 两次查询之间窗口已关闭，下轮复查。缺少命令或超时仍要报错。
      if (e.code !== 1 || e.killed) throw e
    }
  }
}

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
  const app = spawn(path, [], { stdio: 'inherit', env, timeout: 70_000, killSignal: 'SIGKILL' })
  await once(app, 'spawn')
  const closed = once(app, 'close')
  try {
    let opened
    for (let n = 0; n < 120; n++) {
      if (app.exitCode !== null || app.signalCode !== null) break
      opened = await viewable(env, app.pid, title)
      if (opened) break
      await tick(250)
    }
    assert.ok(opened, '没有看到桌面程序窗口，请检查 X11 会话和运行时依赖')
    await exec(path, [], { env, timeout: 18000, killSignal: 'SIGKILL' })
    assert.equal(await viewable(env, app.pid, title), opened, '第二次启动后原窗口不可见')
    assert.equal(app.exitCode, null)
    assert.equal(app.signalCode, null)
    console.log('PASS packaged window and single instance')
  } finally {
    if (app.exitCode === null && app.signalCode === null) app.kill()
    const dispose = setTimeout(() => app.kill('SIGKILL'), 5000)
    try {
      await closed
    } finally {
      clearTimeout(dispose)
    }
  }
}
