import { readFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { makeIssue } from '../public/post.mjs'
import { publish } from '../src/issues.mjs'
import { siteURL } from '../src/site.mjs'

const { values, positionals: [title, file, category = '新闻'] } = parseArgs({
  options: { 'dry-run': { type: 'boolean' } }, allowPositionals: true
})
try {
  if (!title || !file) throw Error('用法：npm run post -- "标题" file.md [新闻|全栈|iOS|随笔] [--dry-run]')
  const issue = makeIssue(title, await readFile(file, 'utf8'), category)
  if (values['dry-run']) console.log(JSON.stringify(issue, null, 2))
  else {
    const result = await publish(issue, process.env.BLOG_TOKEN)
    console.log('已创建公开 Issue', result.html_url)
    console.log('站长提交且部署成功后可访问', siteURL + 'posts/issue-' + result.number + '/')
  }
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
