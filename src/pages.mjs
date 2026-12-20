import MarkdownIt from 'markdown-it'
import { github, repository } from './site.mjs'
import { escape as e } from './feeds.mjs'
import { categories } from '../public/post.mjs'
import { icon } from './layout.mjs'

const md = new MarkdownIt({ html: false })
const owner = repository.split('/')[0]
const date = iso => new Date(Date.parse(iso) + 8 * 3600_000).toISOString().slice(0, 10).replaceAll('-', '.')

export function home(posts) {
  const filters = ['全部', ...categories.filter(tag => posts.some(post => post.category === tag))]
  return `<section class="hero">
    <div><h1>你好，我是 Roni<span>。</span></h1>
    <p>一名 iOS 开发者，记录从移动端到全栈的学习笔记。</p>
    <div class="social"><a href="https://github.com/${owner}" aria-label="GitHub">${icon('github')}</a>
    <a class="feed-link" aria-label="订阅 RSS" href="feed.xml">${icon('rss')}</a></div></div>
    <img src="desk.webp" width="1922" height="818" alt="松林和群山前，一台微笑的电脑旁放着红色咖啡杯">
  </section>
  <section aria-labelledby="latest">
    <div class="bar latest"><h2 id="latest">最新文章</h2>
    <div class="filters" aria-label="文章分类" role="group">${filters.map(tag =>
      `<button aria-pressed="${tag === '全部'}">${tag}</button>`).join('')}</div></div>
    ${posts.map(post => `<a class="row" data-category="${e(post.category)}" href="posts/${post.slug}/">
      <time datetime="${e(post.date)}">${date(post.date)}</time>
      <div><h3>${e(post.title)}</h3><p>${e(post.summary)}</p><small>${e(post.category)}</small></div>
      ${icon('arrow')}</a>`).join('')}
  </section>`
}

export function article(post) {
  return `<article class="page reading">
    <h1>${e(post.title)}</h1>
    <div class="meta"><time datetime="${e(post.date)}">${date(post.date)}</time> · ${e(post.category)}</div>
    <div class="prose">${md.render(post.body)}</div>
    <a class="back" href="../../">返回首页</a>
  </article>`
}

export function archive(posts, entries) {
  const years = Map.groupBy(posts, post => date(post.date).slice(0, 4))
  return `<section class="page reading archive"><h1>归档</h1>
  ${Array.from(years, ([year, list]) => `<h2>${year}</h2>${list.map(post =>
    `<a href="../posts/${post.slug}/"><time>${date(post.date).slice(5)}</time>${e(post.title)}${icon('arrow')}</a>`).join('')}`).join('')}
  ${entries.length ? `<h2>订阅动态</h2>${entries.map(item => `<a href="${e(item.url)}" rel="noreferrer"><small>${e(item.source)}</small>${e(item.title)}${icon('arrow')}</a>`).join('')}` : ''}
  </section>`
}

export const about = `<article class="page reading">
  <h1>关于我</h1>
  <div class="prose"><p>你好，我是 Roni，一名 iOS 开发者，也接触过 Android。最近我在用这个博客学习全栈开发。</p>
  <p>这里会记录我在移动端开发、搭建网站和自动化发布中遇到的问题。第一次来，可以从<a href="../posts/first-deploy/">博客的第一次部署</a>开始读。</p>
  <h2>博客的另一面</h2>
  <p>想在自己的 App 里显示这些文章，可以读取<a href="../api/posts.json">文章列表 JSON</a>。想跟着做一遍，可以在 <a href="${github}">GitHub 仓库</a>里找到源码和中文教程。</p>
  <p><a class="feed-link" href="../feed.xml">订阅本站 RSS</a></p></div>
</article>`

export const editor = `<section class="page editor">
  <div class="bar heading"><h1>写文章</h1><a class="manage" href="${github}/issues?q=is%3Aissue+author%3A${owner}" target="_blank" rel="noopener">管理已发布文章 ${icon('arrow')}</a></div>
  <form data-repo="${github}">
    <div class="fields"><label>标题<input name="title" placeholder="文章标题" required maxlength="120"></label>
    <label>分类<select name="category">${categories.map(tag => `<option>${tag}</option>`).join('')}</select></label></div>
    <div class="bar"><label for="body">正文</label><div class="switch"><button type="button" aria-pressed="true">编辑</button><button type="button" aria-pressed="false">预览</button></div></div>
    <textarea id="body" name="body" placeholder="用 Markdown 写下正文…" maxlength="60000" required></textarea>
    <div class="prose preview" hidden></div>
    <div class="bar actions"><button class="btn" type="button" id="save">保存本地草稿</button>
    <button type="submit" class="btn dark">前往 GitHub 发布 ${icon('arrow')}</button></div>
    <p>仅站长提交的公开 Issue 会发布到博客。</p>
    <div role="status"></div>
    <a class="continue" hidden target="_blank" rel="noopener">打开 GitHub，粘贴正文后提交 ${icon('arrow')}</a>
  </form>
</section>`
