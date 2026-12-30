/** @file 对讲机。完全替换外框和尾尖，沿用引擎按字素计时、分页和文字效果。 */
/** @param {import('project-ultra/player').PluginKit} kit */
export default function intercom({ styles }) {
  /** @type {import('project-ultra/player').BubblePainter} */
  const draw = (c, view) => {
    const {
      body: { x, y, w, h },
      tip,
      line,
    } = view
    const edge = line.source % 2 ? '#9ef6ee' : '#ffd586'
    const rect = (x, y, w, h, color) => {
      c.fillStyle = color
      c.fillRect(x, y, w, h)
    }
    // 分层矩形切出硬边的四角。所有装饰都相对已排好的安全区定位。
    rect(x - 3, y - 2, w + 6, h + 6, '#06050f')
    rect(x, y, w, h, edge)
    rect(x + 2, y + 2, w - 4, h - 4, '#121329')
    for (const u of [x + 5, x + w - 8]) {
      rect(u, y + 5, 3, 3, edge)
      rect(u, y + h - 8, 3, 3, edge)
    }
    if (tip.x > x + w) {
      rect(x + w, tip.y - 3, tip.x - x - w, 6, '#090616')
      rect(x + w, tip.y - 1, tip.x - x - w, 2, edge)
      rect(tip.x - 5, tip.y - 3, 5, 6, edge)
    }
    const phase = Math.floor(line.clock * 19)
    for (let i = 0; i < 6; i++) {
      const height = line.talking ? 2 + ((phase + i * 3) % 4) * 2 : 2
      rect(x + 14 + i * 5, y + 11 - height, 3, height, edge)
    }
    view.drawText()
  }
  return {
    id: 'ultra/intercom',
    api: 1,
    version: '1.0.0',
    setup(api) {
      return styles.bubble.patch(api, (base) => ({
        ...base,
        draw,
        align: 'center',
        padding: 14,
        tail: 18,
        size: 18,
        lineHeight: 22,
        rows: 3,
        color: '#fefcf6',
        background: '#121329',
      }))
    },
  }
}
