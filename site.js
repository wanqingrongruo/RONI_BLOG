const root = document.body.dataset.root
const filters = document.querySelectorAll('.filters button')
for (const button of filters) {
  button.onclick = () => {
    for (const tab of filters) tab.setAttribute('aria-pressed', tab === button)
    for (const row of document.querySelectorAll('.row')) {
      row.hidden = button.textContent !== '全部' && row.dataset.category !== button.textContent
    }
  }
}

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('[data-close]').onclick = () => dialog.close()
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return
    const box = dialog.getBoundingClientRect()
    if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) dialog.close()
  })
}

const subscribe = document.querySelector('#subscribe')
const copy = subscribe.querySelector('[data-copy]')
for (const link of document.querySelectorAll('.feed-link')) {
  link.onclick = event => {
    event.preventDefault()
    copy.textContent = '复制地址'
    subscribe.showModal()
  }
}
copy.onclick = async () => {
  const url = subscribe.querySelector('input')
  try {
    await navigator.clipboard.writeText(url.value)
    copy.textContent = '已复制'
  } catch {
    url.select()
    copy.textContent = '请手动复制'
  }
}

const search = document.querySelector('#search')
const input = search.querySelector('input')
const results = search.querySelector('.results')
let posts
function showResults() {
  const term = input.value.trim().toLowerCase()
  const found = posts.filter(item => [item.title, item.summary, item.category]
    .some(s => s.toLowerCase().includes(term)))
  results.replaceChildren()
  for (const item of found) {
    const link = document.createElement('a')
    link.href = root + 'posts/' + item.slug + '/'
    link.textContent = item.title
    results.append(link)
  }
  if (!found.length) results.textContent = '没有找到相关文章，换个词试试。'
}
document.querySelector('#search-open').onclick = async () => {
  search.showModal()
  input.value = ''
  results.textContent = '正在加载文章…'
  try {
    if (!posts) {
      const response = await fetch(root + 'api/posts.json')
      if (!response.ok) throw Error()
      posts = await response.json()
    }
    showResults()
    input.oninput = showResults
  } catch {
    results.textContent = '暂时无法加载文章，请稍后重试。'
  }
}
