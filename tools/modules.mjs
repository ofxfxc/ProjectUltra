/** @file 发布库公开入口的唯一工具清单。构建目录、导入别名和手册按相同顺序生成。 */
export const groups = {
  engine: ['project-ultra', '核心规则'],
  player: ['project-ultra/player', 'Canvas 播放器'],
  author: ['project-ultra/author', '创作校验'],
  chart: ['project-ultra/chart', '弹幕时间轴'],
  kit: ['project-ultra/kit', '可选绘制工具'],
}
export const modules = Object.keys(groups)
/** @brief 独立静态入口没有 JS 声明。开发时使用源码，安装后由包清单指向同一份样式。 */
export const styleFiles = {
  'project-ultra/player/touch.css': 'player/controls/touch.css',
}
export const aliases = Object.fromEntries([
  // 具体子路径先于根入口匹配，防止被重写为 engine/index.ts/…。
  ...Object.entries(styleFiles).map(([name, file]) => [name, './src/' + file]),
  ...[...modules].reverse().map((key) => [groups[key][0], './src/' + key + '/index.ts']),
])
