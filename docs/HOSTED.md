# 在自己的网页中托管一局游戏

[回到创作手册](AUTHORING.md) · [平台与出版](PUBLISHING.md) · [插件](PLUGINS.md) · [公开 API](API.md)

如果网页上只有一个离线短篇，可以照常打开单页。下面的接口适用于把播放器放进网站、展台或渠道页面的作者。它们在当前源码中提供。使用旧版包时先查看对应版本的 API。

## 让两个临时窗口互不干扰

设想玩家正在躲弹幕，先打开操作说明，平台又弹出断线提示。操作说明关闭后仍然不能移动。平台恢复了连接，才能归还最后一个暂停。若玩家之前已经按 P 暂停，仍然等他自己按 P 继续。

```ts
import type { Player } from 'project-ultra/player'

export function showHelp(player: Player, panel: HTMLDialogElement) {
  if (panel.open || player.signal.aborted) return
  panel.showModal()
  const release = player.suspend('help')
  panel.addEventListener('close', release, { once: true, signal: player.signal })
}

export function waitForLink(player: Player, restored: AbortSignal) {
  return player.suspend('connection', restored)
}
```

每次调用都会得到一个独立的归还函数。同名请求也分别归还。可重复调用、乱序调用，或把归还函数交给插件作用域的 `own`。已结束的信号不会产生新的暂停。调试时查看 `player.suspensions` 获取来源列表，请使用功能名，不写用户名、令牌或身份证明。

| 想要的效果 | 接口 | 恢复方式 |
| --- | --- | --- |
| 常规暂停，允许玩家继续 | `player.pause(true)` | 继续键、触屏或 `pause(false)` |
| 外部窗口占用，期间不推进游戏 | `player.suspend('help')` | 归还该次占用，或取消对应的信号 |
| 只占用游戏输入，继续演出 | `player.input.lock()` | 调用返回的函数。自制画布指针仍由宿主负责 |
| 一帧结束时停在断点 | `player.pauseAfterFrame()` | 调试器的单步或继续 |

`player.paused` 包括常规暂停和外部占用。`player.suspended` 只回答是否存在外部占用。外部占用期间，玩家操作、调试单步及切换模式内部的恢复请求都不能推进下一帧。当前已进入的逻辑帧仍会完成。归还时丢弃累积时间和未消费的输入。页面转到后台产生的暂停保留到玩家手动继续。画面仍会绘制，宿主的控件也仍属于宿主。用原生模态窗口或 `inert` 管好焦点和额外入口。自定义画笔请保持纯粹，避免绘制时改变剧情。

## 等待平台答复后再创建游戏

`HostedSession` 接受两个函数。页面先显示自己的入口。第一次拿到明确放行的结果后，才由 `start` 创建并启动一个播放器。已有实例在复核时暂停。处理完成后仍可回到原战局。新账号要新建会话。

下面的例子从运营方提供的适配器取得结果。适配器在网页之外完成账号、服务端校验与数据处理。它需要返回 `{ allow: true, validForMs: 正整数 }` 或 `{ allow: false }`。不要给游戏传入原始账号信息。

```ts
import {
  HostedSession, type PlayDecision, type Player, type SessionStatus,
} from 'project-ultra/player'

export function connect(
  check: (signal: AbortSignal) => Promise<PlayDecision>,
  create: () => Player,
  show: (state: SessionStatus) => void,
) {
  const session = new HostedSession({
    check,
    timeoutMs: 15_000,
    start() {
      const p = create()
      try {
        p.start()
        return p
      } catch (error) {
        p.dispose()
        throw error
      }
    },
  })

  const scope = new AbortController()
  const listen = { signal: scope.signal }
  const refresh = () => document.hidden ? session.revoke() : session.check()
  session.addEventListener('change', () => {
    if (session.status === 'closed') scope.abort()
    show(session.status)
  }, listen)
  document.addEventListener('visibilitychange', refresh, listen)
  window.addEventListener('pagehide', () => session.dispose(), listen)
  refresh()
  return session
}
```

若站点通过浏览器的前进后退缓存重新显示页面，应在 `pageshow` 时为已关闭的页面重新创建服务和会话。后台恢复后仍须尊重玩家原来的暂停选择。运营方的主动撤销通知调用 `session.revoke()`，重试按钮调用 `session.check()`，退出或换号调用 `session.dispose()`。在宿主层禁用不适用的按钮，并按账号隔离存档、购买凭据与缓存。

| 状态 | 页面要做的事 |
| --- | --- |
| `idle` | 等待页面准备好或用户主动进入 |
| `checking` | 停止接受游戏输入，展示正在检查 |
| `active` | 允许呈现播放器，其他窗口仍可持有暂停 |
| `denied` | 按平台答复显示帮助与退出入口 |
| `expired` | 此次有效期结束。需要新的确认 |
| `unavailable` | 超时、连接失败、结果无效或启动异常。提供重试与退出 |
| `closed` | 实例已卸载，取消外部监听，不能用重试复活旧账号 |

有效期和超时都是 1 至 2,147,483,647 毫秒的整数。有效期从发出请求算起，包含等待和初始化时间。适配器须将它设为不超过平台许可的剩余时长，不能用一次性成功结果无限续期。重试会取消之前的请求。即使通信层忽略取消，迟到的结果也不能恢复游戏。工具不主动续期、不上传记录、不把答复写入存档。

## 正式上线的边界

浏览器能被关闭、冻结或修改，计时器也可能延后。客户端内的暂停、有效期和界面提示只用来协调体验。运营方应在服务端验证身份、时限、权限、交易和资源访问，及时撤销失效的会话，并检查断网策略。不要将运营密钥、实名数据或可复用的长效凭据打包进 HTML。单页中的脚本和内容可以被读取。仅在同一页面加载完全信任的插件，必要时把游戏与账号页面放在隔离的源。

大陆网络游戏需由出版运营方核对审批、真实有效身份注册登录、防沉迷、内容与未成年人保护等要求。此接口没有连接官方系统，示例不产生备案、版号、授权或测试资质。见[中国大陆网络游戏发行](PUBLISHING.md#中国大陆网络游戏发行)。

## 复测

```sh
node --test tests/hosted.test.mjs tests/player-holds.test.mjs
npm run build
npm run smoke
```

[宿主测试](../tests/hosted-browser.mjs)在断网的独立浏览器中打开游戏、叠加两个暂停、归还其中一个、撤销会话，检查键鼠、触屏、手动暂停和关闭后的行为。[窗口实现](../starter/src/dialog.ts)还处理了原生 `close` 事件晚到的情况。
