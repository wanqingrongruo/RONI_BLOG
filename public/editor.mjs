import MarkdownIt from './markdown.mjs'
import { makeIssue, composeURL } from './post.mjs'

const md = new MarkdownIt({ html: false })
const form = document.querySelector('form')
const [edit, preview] = form.querySelectorAll('.switch button')
const rendered = form.querySelector('.preview')
const status = form.querySelector('[role=status]')
const next = form.querySelector('.continue')
const { title, category, body } = form.elements
const key = 'RONI_BLOG:draft:v1'

function mode(reading) {
  edit.setAttribute('aria-pressed', !reading)
  preview.setAttribute('aria-pressed', reading)
  rendered.hidden = !reading
  body.hidden = reading
  if (reading) rendered.innerHTML = md.render(body.value) || '<p>还没有正文。</p>'
}
edit.onclick = () => mode(false)
preview.onclick = () => mode(true)
body.oninvalid = () => mode(false)
form.oninput = () => {
  status.textContent = ''
  next.hidden = true
}

try {
  const saved = JSON.parse(localStorage.getItem(key))
  if (saved) {
    title.value = saved.title
    category.value = saved.category
    body.value = saved.body
    status.textContent = '已恢复此浏览器的草稿。'
  }
} catch { status.textContent = '此浏览器无法恢复草稿。' }

form.querySelector('#save').onclick = () => {
  try {
    localStorage.setItem(key, JSON.stringify(Object.fromEntries(new FormData(form))))
    status.textContent = '草稿已保存到此浏览器，保存下一篇会覆盖它。'
  } catch { status.textContent = '浏览器禁止本地保存，请复制正文备份。' }
}

form.onsubmit = async event => {
  event.preventDefault()
  try {
    const issue = makeIssue(title.value, body.value, category.value)
    const { href, paste } = composeURL(form.dataset.repo, issue)
    if (paste) {
      next.textContent = '打开 GitHub，粘贴正文后提交'
      next.href = href
      next.hidden = false
      try {
        await navigator.clipboard.writeText(issue.body)
        status.textContent = '长文已复制。打开下方链接，将正文粘贴到描述栏。'
      } catch {
        mode(false)
        body.select()
        status.textContent = '请先手动复制长文，再打开下方链接。'
      }
    } else {
      window.open(href, '_blank', 'noopener,noreferrer')
      next.href = href
      next.textContent = '重新打开发布页'
      status.textContent = '请在 GitHub 确认标题和正文，点击 Create 提交。'
      next.hidden = false
    }
  } catch (error) { status.textContent = error.message }
}
