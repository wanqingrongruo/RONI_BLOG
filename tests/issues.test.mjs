import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeIssue, composeURL } from '../public/post.mjs'
import { fromIssue, publish } from '../src/issues.mjs'
import { github, author } from '../src/site.mjs'

const issue = {
  number: 12, user: { id: author, login: 'wanqingrongruo' }, state: 'open',
  ...makeIssue('第一篇', '## 新闻\n\n你好！', '新闻')
}

test('只有站长发布的、前缀正确的开放 Issue 成为文章', () => {
  assert.equal(fromIssue(issue).slug, 'issue-12')
  for (const change of [{ state: 'closed' }, { user: { ...issue.user, id: 1 } },
    { pull_request: {} }, { title: 'bug' }, { title: '[博客/假] x' }, { body: ' ' }]) {
    assert.equal(fromIssue({ ...issue, ...change }), null)
  }
})
test('短文预填，长文改用复制粘贴', () => {
  const { href, paste } = composeURL(github, issue)
  assert.equal(paste, false)
  assert.equal(new URL(href).searchParams.get('body'), issue.body)
  const long = composeURL(github, { ...issue, body: '文'.repeat(2000) })
  assert.equal(long.paste, true)
  assert.equal(new URL(long.href).searchParams.has('body'), false)
})
test('拒绝空正文、超长标题和无凭据请求', async () => {
  assert.throws(() => makeIssue('标题', '', '新闻'))
  assert.throws(() => makeIssue('A'.repeat(121), '内容', '新闻'))
  await assert.rejects(publish(issue, ''), /BLOG_TOKEN/)
})
