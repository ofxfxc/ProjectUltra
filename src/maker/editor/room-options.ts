/** @brief 选项相同就保留原节点，键盘导航与输入法候选不被取景刷新打断。 */
export function roomOptions(node: HTMLSelectElement, rows: [string, string][], selected: string) {
  if (
    node.options.length !== rows.length ||
    rows.some(([v, t], i) => node.options[i].value !== v || node.options[i].text !== t)
  ) {
    node.replaceChildren(...rows.map(([v, t]) => new Option(t, v)))
  }
  if (node.value !== selected) node.value = selected
}
