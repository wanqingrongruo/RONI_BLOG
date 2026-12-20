import assert from 'node:assert/strict'
import { siteURL } from '../src/site.mjs'
import { parseFeed } from '../src/feeds.mjs'

const base = process.argv[2] || siteURL
const version = Date.now()
async function read(path, type) {
  const url = new URL(path, base)
  url.searchParams.set('check', version)
  const r = await fetch(url, { signal: AbortSignal.timeout(20000) })
  console.log(r.status, path || '/', r.headers.get('Content-Type'))
  assert.equal(r.status, 200, path)
  assert.ok(r.headers.get('Content-Type')?.includes(type), path + ' 响应类型错误')
  return type === 'json' ? r.json() : r.text()
}
const [health, index, admin, posts, xml, reading] = await Promise.all([
  read('health.json', 'json'), read('', 'html'), read('admin/', 'html'),
  read('api/posts.json', 'json'), read('feed.xml', 'xml'), read('api/reading.json', 'json'),
  read('editor.mjs', 'javascript'), read('style.css', 'css')
])
assert.equal(health.status, 'ok')
assert.equal(health.posts, posts.length)
assert.equal(health.sources, reading.length)
assert.ok(admin.includes('前往 GitHub 发布'))
const items = parseFeed(xml, { url: siteURL, name: 'Roni' })
assert.equal(items.length, Math.min(6, posts.length))
for (const [i, item] of items.entries()) {
  assert.equal(item.url, posts[i].url)
  assert.equal(item.title, posts[i].title)
  assert.ok(index.includes('href="posts/' + posts[i].slug + '/"'))
}
if (posts.length) await read('posts/' + posts[0].slug + '/', 'html')
console.log(`通过。代码版本 ${health.revision}，本站文章 ${posts.length} 篇，外部动态 ${reading.length} 条。`)
