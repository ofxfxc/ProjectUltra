/** @file 图片、声音和 Tiled 文件在构建时内联，图片返回数据 URL，声音返回字节数组。 */
declare module '*.png' {
  const url: string
  export default url
}
declare module '*.webp' {
  const url: string
  export default url
}
declare module '*.wav' {
  const data: Uint8Array
  export default data
}
declare module '*.ogg' {
  const data: Uint8Array
  export default data
}
declare module '*.tmj' {
  const data: unknown
  export default data
}
declare module '*.tsj' {
  const data: unknown
  export default data
}
