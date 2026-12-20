# 从管理页到自动化发文

## 1. 先分清读、写和发布

| 动作 | 地址 | 使用方式 |
| --- | --- | --- |
| 读文章列表 | [api/posts.json](https://wanqingrongruo.github.io/RONI_BLOG/api/posts.json) | 公开 GET，返回按日期倒序的数组，含标题、摘要和文章链接 |
| 读正文 | [一篇示例文章](https://wanqingrongruo.github.io/RONI_BLOG/posts/first-deploy/) | 打开 JSON 中的 `url`，返回完整 HTML |
| 写新闻 | [管理页](https://wanqingrongruo.github.io/RONI_BLOG/admin/) → [Issues](https://github.com/wanqingrongruo/RONI_BLOG/issues) | 网页登录 GitHub，或由程序调用下方 REST API |
| 订阅本站 | [feed.xml](https://wanqingrongruo.github.io/RONI_BLOG/feed.xml) | 公开 GET，返回最近 30 篇本站文章的 RSS 2.0 |
| 看外部订阅 | [api/reading.json](https://wanqingrongruo.github.io/RONI_BLOG/api/reading.json) | 公开 GET，返回标题、原文 URL 和来源 |
| 看部署版本 | [health.json](https://wanqingrongruo.github.io/RONI_BLOG/health.json) | `revision` 是源码提交号，`posts` 是本站文章数，`sources` 是外部动态条数 |

读请求都由 Pages 提供。写请求发给 `api.github.com`。把 POST 发到 `github.io/RONI_BLOG/api/posts.json` 不会新增文章。内容变化后，Actions 重新生成所有文件，读者不需要 GitHub 账号。

## 2. 自己写一篇

**先在本地练习。** 在[管理页](https://wanqingrongruo.github.io/RONI_BLOG/admin/)输入标题和 Markdown，点预览。保存本地草稿后刷新，确认正文还在。草稿只在当前浏览器的这个站点下保存一份，后一次会覆盖前一次。避免在公用设备上存草稿。

**准备好公开时**，点「前往 GitHub 发布」。短文用 GitHub 的[预填链接](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-an-issue)传递，可能出现在浏览历史。长文会提示先复制、再粘贴进 Description。检查当前账号、标题和内容后提交，不要把密钥或私人资料写进去。

### 为什么其他人不能在这里冒充你发文

任何访客都能打开编辑器。GitHub 负责识别提交账号。工作流会筛选事件，云端[读取脚本](../src/issues.mjs)还会检查创建者的账号名和数字 ID、Issue 类型、开放状态和标题格式。其他人的 Issue、评论、普通 Bug 报告和拉取请求都不会上首页。请只给可信人员仓库写权限，有权限的人可以改源码或编辑已有 Issue。

标题必须像 `[博客/新闻] 第一条消息` 一样，方括号后有一个半角空格。分类可选新闻、iOS、全栈、随笔。第一行非空正文会作为摘要，建议先用普通文本写导语。标题上限 120 个 UTF-16 代码单元，正文上限 60000。

| 需要做什么 | 在 GitHub 上怎么做 | 博客变化 |
| --- | --- | --- |
| 添加 | 新建 Issue | 例如编号 7 对应 `posts/issue-7/` |
| 更新 | 编辑原 Issue 标题或正文 | 原链接不变，按初次创建日期排序 |
| 下架 | Close issue | 下次构建移除文章页、首页条目和订阅条目 |
| 恢复 | Reopen issue | 恢复同一 URL |

管理页的「管理已发布文章」打开 GitHub 的站长 Issue 列表。关闭并不会删除历史，已下载的 RSS 也无法收回。示例文章来自 Git，修改它们需要编辑 `content/posts.json` 和对应的 `.md` 文件后推送。新增文件文章时给它唯一的英文小写 `slug`，只用字母、数字和连字符，保留 `issue-` 前缀给后台文章。`date` 用带时区的 ISO 8601 时间，未来日期也会立即上架。

## 3. 让脚本发文

先在项目目录执行无副作用的演练。

```sh
npm run post -- "博客小记" examples/news.md 新闻 --dry-run
```

它会输出准备发给 GitHub 的 JSON。网页和脚本共用 [makeIssue](../public/post.mjs)，所以两者的格式相同。

```http
POST https://api.github.com/repos/wanqingrongruo/RONI_BLOG/issues
Authorization: Bearer <仅在执行时从环境变量读取>
Content-Type: application/json

{
  "title": "[博客/新闻] 博客小记",
  "body": "这里是第一段摘要。\n\n## 小标题\n\n这里是正文。"
}
```

实际调用由 [scripts/post.mjs](../scripts/post.mjs) 和 [src/issues.mjs](../src/issues.mjs) 完成。`201 Created` 说明 GitHub 已经存储新 Issue，响应里的 `number` 决定文章地址。**部署是异步的。** 记下 `number` 和 `html_url`，等待第二条工作流完成再核对网页。请求超时后先看 Issue 列表，直接重发可能创建重复文章。

### 第一次真实调用

1. 用 `wanqingrongruo` 打开 [Fine-grained personal access tokens](https://github.com/settings/personal-access-tokens/new)。选较短有效期，资源所有者选自己的账号，Only select repositories 只选 `RONI_BLOG`。仓库权限只加 Issues → Read and write，保留平台要求的只读 Metadata。[令牌说明](https://docs.github.com/zh/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)和[写入接口权限](https://docs.github.com/en/rest/issues/issues#create-an-issue)。
2. 编辑 `examples/news.md` 或准备自己的 Markdown 文件。以下 zsh 命令会**创建公开 Issue 并触发发布**。在提示出现后输入令牌，终端不回显。不要把令牌写进仓库、网页、聊天记录或命令历史。
3. 用 `npm run verify` 和 `swift examples/ReadBlog.swift` 查看更新。仅使用网页后台发文时不用创建令牌。

```zsh
(
  read -rs 'BLOG_TOKEN?输入本次发文令牌：'
  echo
  export BLOG_TOKEN
  npm run post -- "博客小记" examples/news.md 新闻
)
```

子 Shell 退出时变量随之消失。无人值守脚本可以由运行环境的秘密存储注入 `BLOG_TOKEN`。不要把令牌编译进 iOS 应用。云端自动构建已经使用 GitHub 提供的临时令牌，不需要把个人令牌配给 Pages。使用其他机器账号或默认 Actions 机器人创建的 Issue 不会通过本站的作者检查。

修改和下架共用 [PATCH 接口](https://docs.github.com/en/rest/issues/issues#update-an-issue)，路径是 `/repos/wanqingrongruo/RONI_BLOG/issues/{number}`。替换正文发送 `{"body":"新的完整正文"}`，下架发送 `{"state":"closed"}`，恢复发送 `{"state":"open"}`。自动化系统要保存 Issue 编号，更新同一条消息时优先 PATCH。

## 4. 从 Swift 回到浏览器

运行 `swift examples/ReadBlog.swift`，再看[源码](../examples/ReadBlog.swift)。`URLSession` 取回数据，检查响应码，`JSONDecoder` 解码数组，最后按 `slug` 识别文章。浏览器点击搜索时，[site.js](../public/site.js) 中的 `fetch` 读取同一份 JSON。

试着在 Swift 示例中只打印 `category == "新闻"` 的记录。再把 URL 中的仓库名临时写错，观察 404。恢复 URL 后运行 `npm run verify` 区分服务故障和客户端模型错误。

<a id="rss"></a>
## 5. 处理两种方向的 RSS

**读者订阅你。** 打开首页点「订阅」，把 `https://wanqingrongruo.github.io/RONI_BLOG/feed.xml` 加入阅读器。本站用文章永久链接作为 `guid`，所以改标题能沿用同一标识。读者看到更新还取决于阅读器的轮询间隔和缓存。

**你订阅其他站点。** 打开[归档](https://wanqingrongruo.github.io/RONI_BLOG/archive/)查看 Swift.org 的更新，再对照[原始 Atom 文件](https://www.swift.org/atom.xml)。解析器在 [src/feeds.mjs](../src/feeds.mjs) 中，支持常见 RSS 2.0 和 Atom。只读取标题和 HTTPS 原文链接，按 URL 去重，每个源取前 6 条，不会自动转载全文。

1. 在 [src/site.mjs](../src/site.mjs) 的 `feeds` 数组加入一条 `{ name: '来源名称', url: '该来源的公开 HTTPS 订阅地址' }`。先在浏览器确认返回 XML，使用最终地址，不要放带有密钥的私有地址。
2. 运行 `npm run build:cloud`，再运行 `npm run preview`。打开本地归档和 `api/reading.json`。若预览已在运行，构建后刷新即可。
3. 确认无误后提交 `src/site.mjs` 并推送。云端在发文、推送和手动运行时同步，还会按 `23 1 * * *` 每天北京时间 09:23 尝试刷新。排队可能导致延迟。[GitHub 事件和定时任务](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)说明了触发条件，公开仓库连续 60 天没有活动可能[自动停用计划工作流](https://docs.github.com/zh/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows)。

外部源超时、重定向、XML 解析失败或超过 4 MB 时，本轮跳过该源。读取站长 Issue 失败则停止整次构建，保留线上旧版本。两种故障分别影响附加信息和博客本身，因此处理方式不同。
