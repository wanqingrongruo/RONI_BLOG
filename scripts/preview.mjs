import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { siteURL } from '../src/site.mjs'

const azure = process.argv.includes('--azure')
const base = azure ? '/' : new URL(siteURL).pathname
const directory = azure ? 'dist-azure' : 'dist'
const types = {
  '.css': 'text/css', '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.xml': 'application/xml', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp'
}
const server = createServer(async (req, res) => {
  try {
    let path = new URL(req.url, 'http://localhost').pathname
    if (path.startsWith(base)) path = path.slice(base.length - 1)
    if (!/^\/[a-zA-Z0-9/.=_-]*$/.test(path) || path.includes('..')) throw Error()
    if (!extname(path) && !path.endsWith('/')) {
      res.writeHead(301, { Location: new URL(req.url, 'http://localhost').pathname + '/' }).end()
      return
    }
    if (path.endsWith('/')) path += 'index.html'
    const data = await readFile(directory + path)
    res.writeHead(200, { 'Content-Type': types[extname(path)] || 'text/plain', 'Cache-Control': 'no-store' })
    res.end(data)
  } catch {
    res.writeHead(404).end('Not found')
  }
})
server.listen(Number(process.env.PORT || (azure ? 4174 : 4173)), '127.0.0.1', () =>
  console.log(`http://127.0.0.1:${server.address().port}${base}`))
