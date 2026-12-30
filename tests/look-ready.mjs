/** @file 监听创作页真实的取景完成状态，不依赖机器绘制一帧的快慢。 */
/** @brief 属性表可以先写入，页数、读数和选项等到同一轮战斗重绘后才生效。 */
export async function readyLook(p, part) {
  await p.waitForSelector('#look-preview[aria-busy="false"]')
  await p.waitForSelector('#game[data-state="edit/look/' + part + '"]')
}
