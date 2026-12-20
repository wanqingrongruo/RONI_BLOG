import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { siteURL } from '../src/site.mjs'
import { parseFeed } from '../src/feeds.mjs'

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { snapshot: { type: 'string' } }
})
const base = positionals[0] || siteURL
const version = Date.now()
async function read(path, type) {
  const url = new URL(path, base)
  url.searchParams.set('check', version)
  const r = await fetch(url, { signal: AbortSignal.timeout(20000), redirect: 'manual' })
  console.log(r.status, path || '/', r.headers.get('Content-Type'))
  assert.equal(r.status, 200, path)
  assert.ok(r.headers.get('Content-Type')?.includes(type), path + ' 响应类型错误')
  return type === 'json' ? r.json() : r.text()
}
const [health, index, admin, posts, xml, reading] = await Promise.all([
  read('health.json', 'json'), read('', 'html'), read('admin/', 'html'),
  read('api/posts.json', 'json'), read('feed.xml', 'xml'), read('api/reading.json', 'json'),
  read('editor.mjs', 'javascript'), read('style.css', 'css'),
  read('markdown.mjs', 'javascript'), read('post.mjs', 'javascript'), read('site.js', 'javascript')
])
assert.equal(health.status, 'ok')
assert.equal(health.posts, posts.length)
assert.equal(health.sources, reading.length)
assert.ok(admin.includes('前往 GitHub 发布'))
if (values.snapshot) {
  const snapshot = file => readFile(join(values.snapshot, file), 'utf8')
  assert.deepEqual(health, JSON.parse(await snapshot('health.json')), '线上版本不一致')
  assert.deepEqual(posts, JSON.parse(await snapshot('api/posts.json')), '文章列表不一致')
  assert.deepEqual(reading, JSON.parse(await snapshot('api/reading.json')), '外部订阅不一致')
  assert.equal(xml, await snapshot('feed.xml'), 'RSS 不一致')
  assert.equal(index, await snapshot('index.html'), '首页不一致')
}
const items = parseFeed(xml, { url: siteURL, name: 'Roni' })
assert.equal(items.length, Math.min(6, posts.length))
for (const [i, item] of items.entries()) {
  assert.equal(item.url, posts[i].url)
  assert.equal(item.title, posts[i].title)
  assert.ok(index.includes('href="posts/' + posts[i].slug + '/"'))
}
if (posts.length) await read('posts/' + posts[0].slug + '/', 'html')
console.log(`通过。代码版本 ${health.revision}，本站文章 ${posts.length} 篇，外部动态 ${reading.length} 条。`)
