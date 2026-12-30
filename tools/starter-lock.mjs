/** @file 独立工程继承仓库锁定的工具链和各平台可选包，生成时不访问注册表。 */
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

/**
 * @brief 从当前仓库的 lockfile v3 提取 TypeScript 与 esbuild 的完整依赖集合。
 * @details 本地引擎的 SRI 按本次实际交付的 tar 包计算。只接受扁平、固定版本的子树。
 *          将来加入新依赖或改为嵌套安装时显式失败，防止把不完整的锁文件交给作者。
 */
export async function starterLock(config, engine, archive) {
  const { name, version, dependencies, devDependencies, engines } = config
  const { packages, lockfileVersion } = JSON.parse(await readFile('package-lock.json', 'utf8'))
  if (lockfileVersion !== 3 || Object.keys(engine.dependencies ?? {}).length)
    throw Error('请更新独立工程的依赖锁定方式')
  const selected = new Map()
  function collect(id, expected) {
    const path = 'node_modules/' + id
    const value = packages[path]
    if (value?.version !== expected || !value?.integrity || value.peerDependencies)
      throw Error('独立工程缺少固定版本的依赖 ' + id + '@' + expected)
    if (selected.has(path)) return
    selected.set(path, value)
    for (const [key, target] of Object.entries({ ...value.dependencies, ...value.optionalDependencies }))
      collect(key, target)
  }
  for (const [id, target] of Object.entries(devDependencies)) collect(id, target)
  selected.set('node_modules/' + engine.name, {
    version: engine.version,
    resolved: dependencies[engine.name],
    integrity:
      'sha512-' +
      createHash('sha512')
        .update(await readFile(archive))
        .digest('base64'),
    license: engine.license,
    engines: engine.engines,
  })
  return {
    name,
    version,
    lockfileVersion,
    requires: true,
    packages: {
      '': { name, version, dependencies, devDependencies, engines },
      ...Object.fromEntries([...selected].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))),
    },
  }
}
