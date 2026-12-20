import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fromIssue, publish, listPosts } from '../src/issues.mjs'
import { author, repository, siteURL } from '../src/site.mjs'
import { article, home } from '../src/pages.mjs'
import { makeIssue } from '../public/post.mjs'
import { parseFeed, rss } from '../src/feeds.mjs'

test('模拟发布、更新、关闭，验证网页和订阅内容一致，测试不会写入 GitHub', async t => {
  let saved
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(new URL(url).pathname, '/repos/' + repository + '/issues')
    assert.equal(options.headers.Authorization, 'Bearer local-test')
    if (options.method === 'POST') {
      saved = {
        ...JSON.parse(options.body), state: 'open', number: 7,
        user: { id: author, login: repository.split('/')[0] }, created_at: '2026-12-19T18:00:00Z'
      }
      return Response.json(saved, { status: 201 })
    }
    return Response.json([saved])
  })
  const issue = makeIssue('研发 & 测试', '**示例** <script>1</script>', '新闻')
  const response = await publish(issue, 'local-test')
  const [post] = await listPosts('local-test')
  assert.deepEqual(post, fromIssue(response))
  assert.match(home([post]), /2026.12.20/)
  assert.match(home([post]), /研发 &amp; 测试/)
  assert.match(article(post), /<strong>示例<\/strong>/)
  assert.doesNotMatch(article(post), /<script>/)
  const url = siteURL + 'posts/' + post.slug + '/'
  assert.equal(parseFeed(rss([{ ...post, url }]), { name: 'Roni', url })[0].url, url)
  saved.title = '[博客/新闻] 更新'
  assert.equal((await listPosts('local-test'))[0].slug, post.slug)
  saved.state = 'closed'
  assert.deepEqual(await listPosts('local-test'), [])
})

test('云端 403 时停止构建，不用空文章覆盖线上内容', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 403 }))
  await assert.rejects(listPosts('local-test'), /403/)
})
