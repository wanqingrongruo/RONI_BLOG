# Roni 的博客

从 iOS 开发出发，用一个可公开访问的博客练习云端部署、H5、API 和 RSS。

[打开博客](https://wanqingrongruo.github.io/RONI_BLOG/) · [写文章](https://wanqingrongruo.github.io/RONI_BLOG/admin/) · [部署记录](https://github.com/wanqingrongruo/RONI_BLOG/actions) · [文章 JSON](https://wanqingrongruo.github.io/RONI_BLOG/api/posts.json) · [RSS](https://wanqingrongruo.github.io/RONI_BLOG/feed.xml)

## 第一堂课，亲手发布一条新闻

1. 先打开[归档](https://wanqingrongruo.github.io/RONI_BLOG/archive/)，记住第一篇文章的标题。再到 [Actions](https://github.com/wanqingrongruo/RONI_BLOG/actions) 看一次绿色的构建记录。
2. 用站长账号 `wanqingrongruo` 登录 GitHub。在[管理页](https://wanqingrongruo.github.io/RONI_BLOG/admin/)填标题、选「新闻」、写正文，点击「预览」。草稿可保存在当前浏览器。
3. **下一步会公开内容。** 点「前往 GitHub 发布」，确认标题保留 `[博客/新闻] ` 前缀并有正文，再在 GitHub 点击 Create。长文按照编辑器提示粘贴。只有站长创建且符合格式的开放 Issue 会成为文章。
4. 到 Actions 看「触发博客发布」和「构建并上线博客」两次运行。第二次的 `site / deploy` 成功后，打开首页、JSON 和 RSS 核对同一标题。
5. 在 Mac 的项目目录运行 `swift examples/ReadBlog.swift`。同一标题出现在终端，这就完成了从云端写入、网页发布到客户端读取的闭环。

修改新闻时编辑原 Issue。关闭 Issue 会触发下架，重新打开会复用原网址。公开 Issue、历史和已被订阅的内容仍可能留存。四篇起始文章是教学示例，标题、日期和正文可以在 [content](content/) 里替换。

## 按顺序学习

| 阶段 | 动手目标 | 教程 |
| --- | --- | --- |
| 1. 云端 | 看懂 HTTPS、Pages、工作流和运行日志 | [读懂一次部署](docs/workflow.md#cloud) |
| 2. H5 | 在本地改页面，构建后上线，并检查版本 | [从源码到 dist](docs/workflow.md#h5) |
| 3. 内容和接口 | 用程序发文、编辑、下架，接入 Swift | [发布与接口](docs/publish.md) |
| 4. RSS | 订阅这个博客，给归档接一个新订阅源 | [双向 RSS](docs/publish.md#rss) |
| 5. 运维 | 排查 404、限流、缓存，恢复上一个版本 | [排错和回滚](docs/workflow.md#ops) |
| 5.1 双站部署 | 保留 GitHub Pages，接入 Azure Free，测量国内访问速度 | [Azure 配置与对比测速](docs/azure.md) |
| 6. 正式域名和后端 | 规划独立域名、国内访问和数据库 | [下一阶段](docs/workflow.md#next) |

## 本地运行

在这个目录执行以下命令。推荐 Node.js 24，已安装 nvm 时可先运行 `nvm install` 和 `nvm use`。

```sh
npm ci
npm test
npm run dev
```

访问 [本地博客](http://127.0.0.1:4173/RONI_BLOG/)。修改后在第二个终端执行 `npm run build`，再刷新浏览器。按 Control-C 停止预览。

- `npm run build` 离线生成示例文章。`npm run build:cloud` 还会读取真实 Issues 和外部订阅源。两者都只写本地的 `dist/`。
- `npm run verify` 检查**线上**站点。测试本地改用 `npm run verify -- http://127.0.0.1:4173/RONI_BLOG/`。
- `npm run post -- "博客小记" examples/news.md 新闻 --dry-run` 预览自动发文请求，不写 GitHub。

## 这一版的边界

公开仓库使用 [GitHub Pages](https://docs.github.com/zh/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) 和 [Actions 标准运行器](https://docs.github.com/en/actions/reference/runners/github-hosted-runners)。当前做法无需购买主机、域名或数据库。本站使用 GitHub 提供的 HTTPS 项目地址，域名归平台所有。[Pages 有用量限制](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)。

后端由 GitHub 处理登录、Issue 存储和写接口，Node.js 在云端按事件运行。页面、JSON 和 RSS 在构建完成后一起更新。管理页可公开打开，提交权限由 GitHub 和构建时的作者校验共同控制。此版本没有常驻的自建 API 服务、独立账号系统或私有数据库。
