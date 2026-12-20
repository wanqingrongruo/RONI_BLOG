import { siteURL } from './site.mjs'
import { escape as e } from './feeds.mjs'

const paths = {
  arrow: '<path d="M5 19 19 5M6 5h13v13"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5.5 5.5"/>',
  close: '<path d="M5 5l14 14M5 19 19 5"/>',
  rss: '<circle fill="currentColor" stroke="none" cx="5" cy="19" r="2.45"/><path stroke-width="2.8" d="M3.5 11A9.5 9.5 0 0 1 13 20.5M3.5 4A16.5 16.5 0 0 1 20 20.5"/>',
  github: '<path stroke="none" fill="currentColor" d="M12 .7a11.6 11.6 0 0 0-3.67 22.6c.58.11.79-.25.79-.56v-2.16c-3.23.71-3.91-1.37-3.91-1.37-.53-1.34-1.29-1.7-1.29-1.7-1.05-.73.08-.71.08-.71 1.16.08 1.78 1.2 1.78 1.2 1.04 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.54-2.58-.3-5.29-1.3-5.29-5.74 0-1.27.46-2.3 1.2-3.12-.12-.3-.52-1.48.12-3.08 0 0 .98-.31 3.2 1.2a11 11 0 0 1 5.83 0c2.21-1.51 3.19-1.2 3.19-1.2.64 1.6.24 2.78.12 3.08.75.82 1.2 1.85 1.2 3.12 0 4.45-2.72 5.44-5.31 5.73.42.36.79 1.07.79 2.15v3.18c0 .31.21.68.8.56A11.6 11.6 0 0 0 12 .7Z"/>'
}
export const icon = name => `<svg class="icon ${name}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`

export function layout(path, title, body, description = '一名 iOS 开发者，记录从移动端到全栈的学习笔记。') {
  const root = '../'.repeat(path.split('/').length - 1) || './'
  const nav = (href, label) => `<a href="${root}${href}"${href === path ? ' aria-current="page"' : ''}>${label}</a>`
  const admin = path === 'admin/'
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; img-src 'self' https: data:; object-src 'none'; base-uri 'none'; form-action 'none'">
  <meta name="referrer" content="no-referrer">
  <title>${title ? e(title) + ' · ' : ''}Roni 的博客</title>
  <meta name="description" content="${e(description)}">
  ${admin ? '<meta name="robots" content="noindex">' : ''}
  <link rel="canonical" href="${siteURL}${path}">
  <link rel="icon" href="${root}icon.svg">
  <link rel="alternate" type="application/rss+xml" title="Roni 的博客" href="${root}feed.xml">
  <link rel="stylesheet" href="${root}style.css">
  <script src="${root}site.js" defer></script>
  ${admin ? '<script type="module" src="../editor.mjs"></script>' : ''}
</head>
<body data-root="${root}">
  <header class="mast">
    <a class="brand" href="${root}" aria-label="Roni 首页">Roni<span>.</span></a>
    <nav aria-label="主导航">
      ${nav('', '首页')} ${nav('archive/', '归档')} ${nav('about/', '关于')}
      <button type="button" id="search-open" aria-label="搜索文章">${icon('search')}</button>
      <a class="feed-link subscribe" href="${root}feed.xml" aria-label="订阅 RSS">${icon('rss')}<span>订阅</span></a>
    </nav>
  </header>
  <main>${body}</main>
  <footer><a href="${admin ? root : root + 'admin/'}">${admin ? '返回首页' : '管理'}</a></footer>
  <dialog id="search" aria-labelledby="search-title">
    <div class="bar"><h2 id="search-title">搜索文章</h2><button data-close aria-label="关闭">${icon('close')}</button></div>
    <input type="search" placeholder="搜索标题、摘要和分类" aria-label="关键词" autofocus>
    <div class="results" aria-live="polite"></div>
  </dialog>
  <dialog id="subscribe" aria-labelledby="subscribe-title">
    <div class="bar"><h2 id="subscribe-title">订阅 RSS</h2><button data-close aria-label="关闭">${icon('close')}</button></div>
    <p>将订阅地址添加到 RSS 阅读器，就能收到新文章。</p>
    <input readonly aria-label="订阅地址" value="${siteURL}feed.xml">
    <div class="bar"><a href="${root}feed.xml">查看 XML</a><button class="btn dark" data-copy>复制地址</button></div>
  </dialog>
</body>
</html>`
}
