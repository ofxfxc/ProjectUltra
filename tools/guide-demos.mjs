/** @file 直接取出手册中的 TypeScript 小项目，对打包后的公开入口运行。仅执行审阅过的仓库内示例。 */
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'

/** @brief 通过标准输入交给 Node 执行。样例使用发布包里的模块路径，不借用仓库内部接口。 */
export function checkShop(snippets) {
  const shop = [...snippets.values()].filter(({ file }) => file === 'docs/ITEMS.md')
  assert.equal(shop.length, 2, '请同步商店手册的示例回放')
  const steps = `
    import assert from 'node:assert/strict'
    const step = (...keys) => keys.forEach(key => game.step(1 / 60, new Set(), new Set([key])))
    step('ok', 'ok', 'down', 'down', 'ok', 'ok', 'back')
    assert.equal(game.world.shop, 'desk')
    assert.ok(!known(game))
    step('ok', 'ok', 'ok', 'ok', 'ok', 'back')
    assert.ok(known(game))
    step('up', 'ok', 'ok', 'ok')
    assert.equal(game.stock.count(1), 1)
    assert.equal(game.stock.count(0), 0)
    assert.ok(!repair(game))
    assert.ok(game.buy(0))
    assert.ok(repair(game))
    assert.equal(game.stock.count(1), 2)
    assert.equal(game.gold, 9)
    assert.equal(game.stockLeft(0), 1)
    assert.deepEqual(game.diagnostics.issues, [])
    game.dispose()
  `
  execFileSync(process.execPath, ['--input-type=module-typescript'], {
    input: shop
      .map(({ source }) => source)
      .concat(steps)
      .join('\n'),
    timeout: 20000,
    stdio: ['pipe', 'inherit', 'inherit'],
  })
}
