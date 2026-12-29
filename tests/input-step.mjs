/**
 * @brief 让真实页面在下一次独立操作前消费输入。由 Playwright 在浏览器上下文执行。
 * @details 这些验收用例使用正常速度。两次绘制可能间隔不到一个 60 Hz 逻辑步，
 *          尤其在高刷屏上。以首个绘制时戳为准，等到至少经过一个步长的绘制结束。
 */
export function nextInputStep() {
  return new Promise((resolve) => {
    requestAnimationFrame((start) => {
      function check(now) {
        if (now - start >= 1000 / 60) resolve()
        else requestAnimationFrame(check)
      }
      requestAnimationFrame(check)
    })
  })
}
