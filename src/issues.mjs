import { repository, author } from './site.mjs'
import { makeIssue } from '../public/post.mjs'

const endpoint = 'https://api.github.com/repos/' + repository + '/issues'
const owner = repository.split('/')[0]

export function fromIssue(issue) {
  if (issue.pull_request || issue.state !== 'open' || issue.user?.id !== author ||
      issue.user.login !== owner || !Number.isSafeInteger(issue.number)) return null
  const match = /^\[博客\/([^\]]+)\] (.+)$/.exec(issue.title)
  if (!match || !issue.body) return null
  const [, category, title] = match
  try {
    const { body } = makeIssue(title, issue.body, category)
    return {
      slug: 'issue-' + issue.number,
      title: title.trim(), category, body,
      date: issue.created_at, updated: issue.updated_at,
      summary: body.split(/\r?\n/).find(line => line.trim()).replace(/^#+\s*/, '').slice(0, 96)
    }
  } catch {
    console.warn(`跳过格式不正确的 Issue #${issue.number}`)
    return null
  }
}

async function request(url, token, options = {}) {
  const headers = { Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' }
  if (token) headers.Authorization = 'Bearer ' + token
  const response = await fetch(url, { ...options, headers, redirect: 'error', signal: AbortSignal.timeout(20000) })
  if (!response.ok) throw Error(`GitHub API 返回 ${response.status}，请检查网络、权限或请求频率`)
  return response.json()
}

// 每次从开放的 Issue 重建。关闭即下架，重新打开保持原 URL。
export async function listPosts(token = process.env.GITHUB_TOKEN) {
  const posts = new Map()
  for (let page = 1; ; page++) {
    const params = new URLSearchParams({ creator: owner, state: 'open', per_page: 100, page })
    const issues = await request(endpoint + '?' + params, token)
    for (const issue of issues) {
      const post = fromIssue(issue)
      if (post) posts.set(post.slug, post)
    }
    if (issues.length < 100) return [...posts.values()]
  }
}

export async function publish(issue, token) {
  if (!token) throw Error('请在本机设置 BLOG_TOKEN，或用 --dry-run 预览请求')
  return request(endpoint, token, { method: 'POST', body: JSON.stringify(issue) })
}
