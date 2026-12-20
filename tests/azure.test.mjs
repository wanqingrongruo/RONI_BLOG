import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { azureOrigin, stageAzure } from '../scripts/stage-azure.mjs'
import { siteURL } from '../src/site.mjs'
import { rss, parseFeed } from '../src/feeds.mjs'
import { layout } from '../src/layout.mjs'

const azure = 'https://mirror-test.2.azurestaticapps.net/'

test('只接收 Azure 默认 HTTPS 域名', () => {
  assert.equal(azureOrigin(azure.slice(0, -1)), azure)
  for (const value of ['', azure + 'bad', 'http://example.azurestaticapps.net/', azure + '?v=1',
    'https://example.azurestaticapps.net.example.com', 'https://user@demo.azurestaticapps.net']) {
    assert.throws(() => azureOrigin(value))
  }
})

test('两站共享文章和版本，镜像链接留在 Azure，保留原订阅标识', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'roni-blog-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await mkdir(join(dir, 'dist/api'), { recursive: true })
  const post = { slug: 'hello', url: siteURL + 'posts/hello/', title: '你好 & Hello', category: '新闻',
    date: '2026-12-20T06:00:00Z', summary: '测试' }
  const files = {
    'index.html': layout('', '', '<p>你好</p>'),
    'api/posts.json': JSON.stringify([post]),
    'feed.xml': rss([post]),
    'health.json': JSON.stringify({ name: 'RONI_BLOG', revision: 'test', status: 'ok' })
  }
  for (const [path, value] of Object.entries(files)) await writeFile(join(dir, 'dist', path), value)
  await stageAzure(azure, dir)
  const read = path => readFile(join(dir, 'dist-azure', path), 'utf8')
  assert.equal(JSON.parse(await read('staticwebapp.config.json')).trailingSlash, 'auto')
  const xml = await read('feed.xml')
  assert.ok(xml.includes('<guid>' + post.url + '</guid>'))
  assert.equal(parseFeed(xml, { name: 'Roni', url: azure })[0].url, azure + 'posts/hello/')
  assert.equal(JSON.parse(await read('api/posts.json'))[0].url, azure + 'posts/hello/')
  assert.ok((await read('index.html')).includes('value="' + azure + 'feed.xml"'))
  assert.equal(await read('health.json'), files['health.json'])
  for (const [path, value] of Object.entries(files)) assert.equal(await readFile(join(dir, 'dist', path), 'utf8'), value)
})
