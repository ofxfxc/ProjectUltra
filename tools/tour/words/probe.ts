/** @file 仅在验收浏览器里按需安装文字探针。原有绘图调用仍由浏览器执行。 */
export type Ink = [string, number, number, number]
declare global {
  interface Window {
    ultraInk?: (canvas: HTMLCanvasElement, draw: () => void) => Ink[]
  }
}

/** @brief 跨页面注入的独立闭包。只在主画布的本帧回调里记录文本、局部坐标和字号。 */
export function installInk() {
  let target: HTMLCanvasElement | undefined
  let rows: Ink[] = []
  let chars = 0
  const proto = CanvasRenderingContext2D.prototype
  for (const key of ['fillText', 'strokeText'] as const) {
    const draw = proto[key]
    proto[key] = function (this: CanvasRenderingContext2D, ...args: Parameters<typeof draw>) {
      const out = draw.apply(this, args)
      if (this.canvas === target) {
        const [value, x, y] = args
        if (
          (typeof value === 'string' || typeof value === 'number') &&
          Number.isFinite(x) &&
          Number.isFinite(y)
        ) {
          const text = String(value)
          if (rows.length >= 2048 || text.length > 8192 || (chars += text.length) > 32768)
            throw Error('单帧文字超过核对上限')
          const size = Number(this.font.match(/(?:^|\s)(\d+(?:\.\d+)?)px/)?.[1] ?? 0)
          rows.push([text, x, y, size])
        }
      }
      return out
    }
  }
  window.ultraInk = (canvas, draw) => {
    target = canvas
    chars = 0
    rows = []
    try {
      draw()
      return rows
    } finally {
      target = undefined
    }
  }
}
