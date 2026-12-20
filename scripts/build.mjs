import { readFile, writeFile, mkdir, cp, rm, copyFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { siteURL } from '../src/site.mjs'
import { listPosts } from '../src/issues.mjs'
import { rss, readFeeds } from '../src/feeds.mjs'
import { home, archive, article, about, editor } from '../src/pages.mjs'
import { layout } from '../src/layout.mjs'
import { categories } from '../public/post.mjs'

// 默认构建不联网。云端必须成功读到站长文章，避免 API 故障造成整批下架。
const cloud = process.argv.includes('--cloud')
const [issues, entries] = cloud ? await Promise.all([listPosts(), readFeeds()]) : [[], []]
const files = JSON.parse(await readFile('content/posts.json', 'utf8'))
for (const post of files) {
  if (!/^[a-z0-9-]+$/.test(post.slug) || post.slug.startsWith('issue-') ||
      !categories.includes(post.category) || !post.title || !post.summary || isNaN(Date.parse(post.date))) {
    throw Error('请检查文章配置：' + post.slug)
  }
  post.body = await readFile('content/' + post.slug + '.md', 'utf8')
}
const posts = [...issues, ...files].sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
if (new Set(posts.map(post => post.slug)).size !== posts.length) throw Error('文章路径重复')
for (const post of posts) post.url = siteURL + 'posts/' + post.slug + '/'

await rm('dist', { recursive: true, force: true })
await cp('public', 'dist', { recursive: true })
await copyFile('node_modules/markdown-it/dist/browser/markdown-it.esm.min.mjs', 'dist/markdown.mjs')
await copyFile('node_modules/markdown-it/LICENSE', 'dist/markdown-license.txt')

async function save(path, data) {
  await mkdir(dirname('dist/' + path), { recursive: true })
  await writeFile('dist/' + path, data)
}
const page = (path, title, html, summary) =>
  save(path + 'index.html', layout(path, title, html, summary))

await page('', '', home(posts))
await page('archive/', '归档', archive(posts, entries))
await page('about/', '关于我', about)
await page('admin/', '写文章', editor)
for (const post of posts) {
  await page('posts/' + post.slug + '/', post.title, article(post), post.summary)
}
await save('api/posts.json', JSON.stringify(posts.map(({ body, ...fields }) => fields), null, 2))
await save('api/reading.json', JSON.stringify(entries, null, 2))
await save('feed.xml', rss(posts))
await save('health.json', JSON.stringify({
  name: 'RONI_BLOG', status: 'ok', posts: posts.length, sources: entries.length,
  revision: process.env.BLOG_REVISION || 'local'
}))
await save('.nojekyll', '')
console.log(`已构建 dist/，共 ${posts.length} 篇文章、${entries.length} 条外部动态`)
