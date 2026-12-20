// 浏览器、命令行和云端共用发布协议。不会把 GitHub 凭据放到网页里。
export const categories = ['新闻', 'iOS', '全栈', '随笔']

export function makeIssue(title, body, category) {
  title = title.trim()
  body = body.trim()
  if (!title || title.length > 120 || /[\r\n]/.test(title)) throw Error('请填写 120 字以内的单行标题')
  if (!body || body.length > 60000) throw Error('请填写 60000 字以内的正文')
  if (!categories.includes(category)) throw Error('请选择有效的分类')
  return { title: `[博客/${category}] ${title}`, body }
}

export function composeURL(repo, issue) {
  const url = new URL(repo + '/issues/new')
  url.searchParams.set('title', issue.title)
  url.searchParams.set('body', issue.body)
  // 过长的查询串可能触发 HTTP 414。让作者在 GitHub 中粘贴长正文。
  const paste = url.href.length > 6000
  if (paste) url.searchParams.delete('body')
  return { href: url.href, paste }
}
