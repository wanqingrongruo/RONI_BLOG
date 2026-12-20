import assert from 'node:assert/strict'
import { setTimeout as pause } from 'node:timers/promises'
import { azureOrigin } from './stage-azure.mjs'
import { siteURL } from '../src/site.mjs'

// 在运行此命令的网络上测量首页 HTML。每轮同时请求，保留异常次数。
const urls = [siteURL, azureOrigin(process.argv[2] || process.env.AZURE_SITE_URL)]
async function snapshot(base) {
  const result = await fetch(base + 'health.json?check=' + Date.now(), { signal: AbortSignal.timeout(20000) })
  if (!result.ok) throw Error('无法读取版本 ' + base + ' HTTP ' + result.status)
  return result.json()
}
const [pages, azure] = await Promise.all(urls.map(snapshot))
assert.deepEqual(pages, azure, '两个站点版本或内容数量不同，待发布完成后再比较。')
assert.equal(pages.name, 'RONI_BLOG')
console.log('当前网络，首页 HTML，版本 ' + pages.revision)

async function measure(url) {
  const start = performance.now()
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(20000) })
    const body = await response.text()
    const elapsed = Math.round(performance.now() - start)
    if (response.status !== 200 || !body.includes('<title>Roni 的博客</title>')) {
      return '页面异常 ' + response.status
    }
    return elapsed
  } catch (error) { return error.name }
}

const samples = [[], []]
for (let i = 0; i < 5; i++) {
  if (i) await pause(1000)
  const pair = await Promise.all(urls.map(measure))
  console.log(`第 ${i + 1} 轮，GitHub Pages ${pair[0]}，Azure ${pair[1]}（毫秒）`)
  pair.forEach((ms, index) => { if (typeof ms === 'number') samples[index].push(ms) })
}
for (const [index, times] of samples.entries()) {
  times.sort((a, b) => a - b)
  const mid = (times.length - 1) / 2
  const median = times.length ? (times[Math.floor(mid)] + times[Math.ceil(mid)]) / 2 + ' ms' : '无'
  console.log(urls[index], `成功 ${times.length}/5，成功请求中位数 ${median}`)
}
console.log('包含连接复用，不含子资源渲染。大陆多地对比请使用 docs/azure.md 中的双站拨测。')
