import { SaxesParser } from 'saxes'
import { siteURL, feeds } from './site.mjs'

export function escape(text) {
  return String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
}

export function rss(posts) {
  const items = posts.slice(0, 30).map(post => {
    const url = escape(post.url)
    return `<item>
  <title>${escape(post.title)}</title>
  <link>${url}</link>
  <guid>${url}</guid>
  <category>${escape(post.category)}</category>
  <description>${escape(post.summary)}</description>
  <pubDate>${new Date(post.date).toUTCString()}</pubDate>
</item>`
  })
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>Roni 的博客</title>
<link>${siteURL}</link>
<description>从移动端到全栈的学习笔记</description>
<language>zh-CN</language>
<atom:link href="${siteURL}feed.xml" rel="self" type="application/rss+xml"/>
${items.join('\n')}
</channel>
</rss>`
}

// 只选取 RSS item 或 Atom entry 的直接子字段。绝不在页面中插入上游 HTML。
export function parseFeed(xml, source) {
  const parser = new SaxesParser()
  const results = new Map()
  const stack = []
  let item, level, field
  parser.on('doctype', () => { throw Error('订阅源不支持 DTD') })
  parser.on('opentag', ({ name, attributes }) => {
    stack.push(name)
    if (!item && (name === 'item' || name === 'entry')) {
      item = { title: '', link: '' }
      level = stack.length
    } else if (item && stack.length === level + 1) {
      if (name === 'title') field = name
      if (name === 'link' && (!attributes.rel || attributes.rel === 'alternate')) {
        if (attributes.href) item.link = attributes.href
        else field = name
      }
    }
  })
  function append(text) { if (item && field) item[field] += text }
  parser.on('text', append)
  parser.on('cdata', append)
  parser.on('closetag', () => {
    if (item && stack.length === level + 1) field = undefined
    if (item && stack.length === level) {
      const title = item.title.trim()
      const link = item.link.trim()
      if (title && link && URL.canParse(link, source.url)) {
        const url = new URL(link, source.url)
        if (url.protocol === 'https:' && !url.username && !url.password) {
          results.set(url.href, { title: title.slice(0, 160), url: url.href, source: source.name })
        }
      }
      item = undefined
    }
    stack.pop()
  })
  parser.write(xml).close()
  return [...results.values()].slice(0, 6)
}

async function readSource(source) {
  const response = await fetch(source.url, { signal: AbortSignal.timeout(15000), redirect: 'error' })
  if (!response.ok) throw Error('HTTP ' + response.status)
  const chunks = []
  let bytes = 0
  for await (const chunk of response.body) {
    bytes += chunk.length
    if (bytes > 4_000_000) throw Error('订阅源超过 4 MB')
    chunks.push(chunk)
  }
  return parseFeed(Buffer.concat(chunks).toString('utf8'), source)
}

export async function readFeeds() {
  const results = await Promise.all(feeds.map(async source => {
    try { return await readSource(source) }
    catch (error) {
      console.warn('订阅源暂时不可用', source.name, error.message)
      return []
    }
  }))
  return [...new Map(results.flat().map(entry => [entry.url, entry])).values()]
}
