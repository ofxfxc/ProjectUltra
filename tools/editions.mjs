/** @file 编译脚本、开发服务器和手册共用的入口。创作页由独立的模板构建。 */
export const stories = { game: 'title', nightline: 'relay', tidefold: 'tide' }

export const pages = {
  '/': 'workshop',
  '/index.html': 'workshop',
  '/adventure.html': 'game',
  '/debug.html': 'debug',
  '/nightline.html': 'nightline',
  '/tidefold.html': 'tidefold',
}

/** @brief 首页和 index.html 共用一个产物。 */
export const editions = [...new Set(Object.values(pages))]
