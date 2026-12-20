import { cp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { siteURL } from '../src/site.mjs'

// 接收 Azure 的默认生产域名。仅允许站点根路径，避免把非预期文本注入 HTML。
export function azureOrigin(value) {
  if (!/^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)*\.azurestaticapps\.net\/?$/.test(value ?? '')) {
    throw Error('请将 AZURE_SITE_URL 设置为 Azure Static Web Apps 的完整 HTTPS 默认地址')
  }
  return new URL(value).href
}

export async function stageAzure(value, directory = '.') {
  const target = azureOrigin(value)
  const source = join(directory, 'dist')
  const dest = join(directory, 'dist-azure')
  const health = JSON.parse(await readFile(join(source, 'health.json'), 'utf8'))
  if (health.name !== 'RONI_BLOG' || health.status !== 'ok') throw Error('缺少有效的博客构建产物')
  await rm(dest, { recursive: true, force: true })
  await cp(source, dest, { recursive: true })

  // 网页内跳转原本就是相对路径。保留 GitHub 的 canonical 和 RSS guid 以免重复收录。
  for (const file of await readdir(dest, { recursive: true })) {
    if (!file.endsWith('.html')) continue
    const path = join(dest, file)
    const html = await readFile(path, 'utf8')
    await writeFile(path, html.replaceAll(`value="${siteURL}feed.xml"`, `value="${target}feed.xml"`))
  }
  const postsPath = join(dest, 'api', 'posts.json')
  const posts = JSON.parse(await readFile(postsPath, 'utf8'))
  for (const post of posts) post.url = target + 'posts/' + post.slug + '/'
  await writeFile(postsPath, JSON.stringify(posts, null, 2))

  const rssPath = join(dest, 'feed.xml')
  const feed = await readFile(rssPath, 'utf8')
  await writeFile(rssPath, feed
    .replaceAll('<link>' + siteURL, '<link>' + target)
    .replaceAll('<atom:link href="' + siteURL, '<atom:link href="' + target))

  const config = {
    // 文件地址必须保持原样，否则 editor.mjs/ 会改变相对 import 的解析目录。
    trailingSlash: 'auto',
    mimeTypes: { '.mjs': 'text/javascript', '.xml': 'application/xml', '.webp': 'image/webp' }
  }
  await writeFile(join(dest, 'staticwebapp.config.json'), JSON.stringify(config, null, 2))
  return health
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await stageAzure(process.argv[2] || process.env.AZURE_SITE_URL)
  console.log(`Azure 目录 dist-azure/ 已生成，版本 ${result.revision}，共 ${result.posts} 篇文章`)
}
