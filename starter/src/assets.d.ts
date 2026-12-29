/** @file 图片、声音和 Tiled 文件在构建时内联，图片和声音返回 data URL。 */
declare module '*.png' {
  const url: string
  export default url
}
declare module '*.webp' {
  const url: string
  export default url
}
declare module '*.wav' {
  const url: string
  export default url
}
declare module '*.ogg' {
  const url: string
  export default url
}
declare module '*.tmj' {
  const data: unknown
  export default data
}
declare module '*.tsj' {
  const data: unknown
  export default data
}
