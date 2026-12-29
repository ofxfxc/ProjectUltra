# 对白、头像与过场

先打开 [chapter.ts](../src/example/chapter.ts) 的 `lines`。对象键对应地图里的事件名。给 `echo` 追加一句台词，就可以在钟塔入口试播。要在开场立刻看效果，也可以把台词放进 [project.ts](../src/example/project.ts) 的 `guide.lines` 第一项。

```ts
{
  speaker: '米露',
  portrait: '2',
  voice: 2,
  speed: 24,
  text: '听。{wait:0.45}是{color:#ffee77}明天{reset}的钟声。\n{voice:3}{speed:10}咚，咚。',
  choices: [{ text: '再听一会', set: 'listened' }, { text: '走吧' }],
}
```

`speaker` 默认取 NPC 名字。`portrait` 由主题函数 [portrait](../src/example/map.ts) 解析。示例支持 `0`、`1`、`2`、`guide`、`vendor`、`warden`。声音编号为 0 到 4，语速单位为每秒字素数。对白支持换行，绘制器按实际字宽换行并分页，选项在最后一页出现。

| 标记 | 效果 |
| --- | --- |
| `{wait:0.45}` | 下一个字出现前等待 0.45 秒 |
| `{speed:10}` | 调整语速 |
| `{color:#ffee77}` | 切换为六位 RGB 颜色 |
| `{voice:3}` | 切换声线 |
| `{reset}` | 恢复白色与本句初始语速、声线 |

Z 在播放时显示本页余下文字，再按一次翻页或确认。X 快速显示文字。标记不会执行脚本。未知格式作为普通文字显示。`typeset` 在支持 `Intl.Segmenter` 的环境按字素切分，其他环境按 Unicode 码点切分。

## 添加过场

给台词设置 `scene: 'lantern'`，再在 [scenes.ts](../src/example/scenes.ts) 的 `scene(id)` 内加入这个分支。示例文件已导入 `Cutscene`、`Ink`、`sfx` 和 `text`。

```ts
if (id === 'lantern') {
  return new Cutscene<Ink>(
    {
      at: 0, duration: 2,
      draw(c, progress) {
        c.save()
        c.globalAlpha = Math.sin(progress * Math.PI)
        c.fillStyle = '#09041f'
        c.fillRect(0, 0, 768, 432)
        c.restore()
      },
    },
    {
      at: 0.4, duration: 1.2,
      enter: () => sfx('pulse'),
      draw(c, progress) {
        text(c, '港口亮起了第一盏灯', 384, 230 - 20 * progress, 24, '#ffe3ac')
      },
    },
  )
}
```

时间单位为秒。`at` 是从演出起点算起的时刻。轨道可以并行，后声明的内容画在上面。`enter` 在轨道开始时触发一次。`draw` 可获取绘图目标、零到一的进度和本轨已播放秒数。绘图过程中用 `save` 与 `restore` 隔离变换和透明度。

播放器在台词出现前播放演出。期间暂停探索、背包和对话。按 Z 或 X 可立即跳过，未开始的音效不会补播。存档保存当前台词位置，重读时从该句的过场开头播放。请把金币、物品和标记变更写到 `Line` 或 `Choice` 的事件字段，保证玩家跳过演出后仍能取得奖励。

`Cutscene<T>` 不依赖 Canvas。使用其他渲染器时，可以把 `T` 换成自己的场景对象。每帧先 `update(dt)` 再 `draw(target)`，用 `done` 判断结束。示例的 `strike` 是守夜人登场，`sunrise` 和 `midnight` 是两条结局。
