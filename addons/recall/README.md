# 回潮　·　独立 TypeScript 插件示例

本例可以给已有的战斗增加一项操作。首次擦弹时留下蓝色菱形标记。移动至少 18 个逻辑像素，再在 3 秒内按一次 Z，就会沿虚线返回。返程需要时间，途中仍会受伤。只在自由移动模式下生效。

## 先试成品

1. 使用 [ProjectUltra 工作台](https://github.com/ofxfxc/ProjectUltra/releases)中的 `-workshop.html`。打开网页，按 F3，展开「本地插件」。
2. 载入本包里的 `dist/recall.mjs`。源码仓库的读者先在项目根目录运行 `npm ci` 和 `npm run plugin`，再从 `dist/plugins` 拿到示范模块和完整工程。
3. 关闭面板，进入「弹幕」第一波。靠近弹体，让心形护盾闪一下，朝另一侧移动，再按 Z。使用触控时，点确认键。
4. 试着先按住 Z 再擦弹。只有松开再按才会发动。在 F3 里卸载 `example/recall`，原有移动操作立即恢复。工作台刷新后需要重新选择文件。

只加载信任的代码。模块和网页拥有相同权限。插件中的 TypeScript 类型、异常报告和卸载机制都不能阻止恶意代码。

## 动手修改

解压整个工程，安装 Node.js 22.18 或更新版本。开发工具需要首次安装。项目已带本地引擎包，无需另一份主仓库或全局安装 TypeScript。在有 `package.json` 的目录执行下面两条命令。

```sh
npm ci
npm test
```

先把 `src/recall.ts` 里的 `settings.speed` 从 490 改为 380。运行 `npm test`，再卸载旧版、载入新生成的 `dist/recall.mjs`。比较返回的速度。`settings.minimum` 控制最短距离，`lifetime` 控制标记保留时间，`timeout` 防止在变形场地内无限追赶一个已经够不到的位置。

| 文件              | 修改方向                                                                           |
| ----------------- | ---------------------------------------------------------------------------------- |
| `src/main.ts`     | 插件标识、显示层、颜色、点线和菱形。只在绘制阶段读状态                             |
| `src/recall.ts`   | 事件条件、有效时间和运动。`scope` 结束自动卸载。用对象身份过滤共用总线上的其他战场 |
| `recall.test.mjs` | 用真正打包的模块检查热装、跨场隔离、途中受伤、长按、超时、模式改变和不同更新频率   |
| `build.mjs`       | 单文件构建。显式阻止重复打包同一份引擎                                             |
| `vendor/`         | 与本例同版本的引擎和声明文件。`package-lock.json` 绑定其校验值                     |

开发时用 `npm run build -- --debug` 生成带内联源码映射的单文件。分享前用 `npm run build` 重新生成，或用 `npm run build -- --minify` 压缩。只需将最终的 `.mjs` 交给玩家。只有接收方需要修改时，才需要附上整个工程。发布自己的版本时，更改入口的 `id` 和测试里用于卸载的 ID。

## 让规则互相独立

- `import type` 只导入声明。真正的运行时对象来自入口函数参数 `kit`。例如使用 `kit.engine` 获取构造函数，使用 `kit.layers` 装配画笔。
- `setup` 由每个游戏实例分别执行。`api.forArenas` 也会接入安装时已经存在的战场。状态放进其回调，不要让地图、试战和练习共用一个全局标记。
- `bullet:contact` 提供擦弹时的坐标。`arena:step` 推进状态。`arena.motion.patch` 只返回本次物理步的位置，碰撞系统仍可检查完整轨迹。画笔在 `layers.graze` 调用 `next()` 继续显示原有特效，所有敌方弹体都画在虚线之上。
- 自己制作的网页可以在代码中调用入口工厂并将返回的插件加入 `Project.plugins`。游戏中的回放需要同版本插件和规则。请随录像说明所用模块，避免把可执行代码塞进存档或录像。

[接口与生命周期](https://github.com/ofxfxc/ProjectUltra/blob/main/docs/PLUGINS.md)　[事件与定时](https://github.com/ofxfxc/ProjectUltra/blob/main/docs/EVENTS.md)　[可查询的类型](https://github.com/ofxfxc/ProjectUltra/blob/main/docs/API.md)

## English

Unzip the standalone project. Open the workshop HTML, press F3 and import `dist/recall.mjs` under Local plugins. In a free-movement wave, graze a bullet, move at least 18 pixels, then press Z within 3 seconds. The return path can still take damage. To change the speed, edit `settings.speed` in `src/recall.ts`, run `npm ci` and `npm test` with Node.js 22.18+, then remove the old module and import the new one. Only load code you trust.

## 日本語

展開後、ワークショップで F3 を押し、ローカルプラグインから `dist/recall.mjs` を読み込みます。自由移動の弾幕で弾をかすめ、18 ピクセル以上離れてから 3 秒以内に Z を押すと、印の位置に戻ります。移動中も被弾します。速度は `src/recall.ts` の `settings.speed` で変更できます。Node.js 22.18 以降で `npm ci` と `npm test` を実行し、古いモジュールを外して読み込み直します。信頼できるコードだけを使ってください。
