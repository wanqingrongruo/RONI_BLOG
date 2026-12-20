# 从云端部署到 H5 上线

先用浏览器追踪一条已经成功的发布，再在本地复现。你可以把 GitHub Actions 理解成一台按需启动的构建机，把 Pages 理解成把构建产物提供给读者的 HTTPS 服务。

<a id="cloud"></a>
## 1. 在云端找到程序运行的位置

先打开 [Pages 设置](https://github.com/wanqingrongruo/RONI_BLOG/settings/pages)（需仓库管理权限）。本站已经配置好，查看即可。记录三项信息。

| 看哪里 | 这个项目的值 | 它负责什么 |
| --- | --- | --- |
| 站点地址 | `https://wanqingrongruo.github.io/RONI_BLOG/` | `wanqingrongruo.github.io` 是主机名，后面的仓库名是路径，大小写要保留 |
| 发布来源 | `gh-pages` 分支、根目录 | 首次开站的静态文件和发布入口，环境规则允许该分支部署 |
| 默认分支 | `main` | 存放代码和教程，日常修改只推送这里 |

开站时先推送了一个极小的 [health.json](https://wanqingrongruo.github.io/RONI_BLOG/health.json)，验证域名、证书和 HTTPS 请求可用，再上线完整网页。这能把网络配置故障和页面代码故障分开排查。在新仓库重做时，先在 Settings → Pages 选择已有的 `gh-pages` 分支与 `/(root)`，再确认环境允许该分支部署。迁移时还要替换站点地址、作者 ID、仓库名和发布入口里的仓库引用。

### 看一遍真实的流水线

打开[一次触发记录](https://github.com/wanqingrongruo/RONI_BLOG/actions/runs/50604566566)和[对应的构建与部署记录](https://github.com/wanqingrongruo/RONI_BLOG/actions/runs/50604579712)。接着在 [Actions 列表](https://github.com/wanqingrongruo/RONI_BLOG/actions)找最新的两次运行。

```mermaid
flowchart TD
  A[推送 main] --> T[触发发布]
  B[站长创建、编辑或关闭 Issue] --> T
  C[每天定时或手动运行] --> T
  T --> D[gh-pages 调用 main 的构建工作流]
  D --> E[安装依赖并运行测试]
  E --> F[Node.js 读取 Markdown、Issues 和外部 RSS]
  F --> G[生成 dist 并上传构建产物]
  G --> H[GitHub Pages 部署]
  H --> I[浏览器读取 HTML]
  H --> J[Swift 读取 JSON]
  H --> K[阅读器读取 RSS]
```

1. [触发器](../.github/workflows/publish.yml)监听推送、站长的 Issue 事件、定时和手动操作。第一条绿色记录说明调度成功。
2. [发布入口](https://github.com/wanqingrongruo/RONI_BLOG/blob/gh-pages/.github/workflows/publish.yml)运行在允许部署的分支，调用 [main 上的构建脚本](../.github/workflows/build.yml)。这样无需保存长期的部署密钥。后续部署上传的是新构建的文件包，`gh-pages` 中的初始 HTML 不会同步更新，**不要手工推送这个分支**，否则可能把首版重新发布。
3. 点开 `site / build`。`checkout` 取出最新 main，`setup-node` 按 `.nvmrc` 准备 Node.js，`npm ci` 依据锁文件还原依赖，`npm test` 验证发布协议，`npm run build:cloud` 生成站点。这部分是持续集成（CI）。
4. 点开 `site / deploy`。此任务拿到发布权限，把上一步上传的构建产物部署给读者。这部分是持续部署（CD）。部署成功后临时计算机可以销毁，读者依然可以访问文件。

**练习**　在 Actions 选择「1 · 触发博客发布」→ Run workflow → 选择 `main` → Run workflow。这个操作会重新发布当前版本。找到第二条记录中输出的文章数，再和线上 `health.json` 对照。只改 Issue 时源码版本号不变，要核对标题和链接。

<a id="h5"></a>
## 2. 在 Mac 上构建前端

H5 在这里指移动端和桌面浏览器都能打开的网页。Node.js 把 Markdown 预先转换成 HTML，这叫静态站点生成（SSG）。访客可以直接读文章，只有筛选、搜索和草稿等交互需要浏览器执行 JavaScript。

| 你熟悉的 iOS 环节 | 这次 Web 练习 |
| --- | --- |
| Xcode 和 Swift 工具链 | Node.js 24 和 npm |
| 依赖清单与 Package.resolved | `package.json` 和 `package-lock.json` |
| SwiftUI 视图结构 | [HTML 模板](../src/pages.mjs)和[公共导航](../src/layout.mjs) |
| 布局、字体与颜色 | [CSS](../public/style.css)，窄屏布局看 `@media` |
| 按钮事件和本地状态 | [site.js](../public/site.js) 和 [editor.mjs](../public/editor.mjs) |
| Archive | [构建脚本](../scripts/build.mjs)生成的 `dist/` |
| 发版后重新拉取内容 | HTTP 请求获取新 HTML、JS、CSS 和 JSON，缓存可能稍晚刷新 |

在本机打开「终端」，已有项目时直接进入目录。换电脑时先 `git clone https://github.com/wanqingrongruo/RONI_BLOG.git`，再进入克隆目录。

```sh
cd ~/Desktop/me/blog
node -v
npm ci
npm test
npm run dev
```

访问 [http://127.0.0.1:4173/RONI_BLOG/](http://127.0.0.1:4173/RONI_BLOG/)。`127.0.0.1` 只指向本机。预览服务仅提供 `dist/`，不需要在本机保存 GitHub 密码。这里不会自动热更新，保留这个终端，在另一个终端进入同一目录继续。

### 第一次改版

1. 在 `src/pages.mjs` 搜索「一名 iOS 开发者」，替换成自己的介绍。同步改 `src/layout.mjs` 中的默认页面描述。
2. 执行 `npm run build` 后刷新本地首页。检查输出文件 `dist/index.html` 中能否找到新介绍。只改 dist 的内容会在下次构建时被覆盖。
3. 打开浏览器开发者工具的 Network 面板，刷新首页，观察 HTML、CSS、JS 和 WebP 请求。点击搜索按钮，再看新出现的 `api/posts.json`。比较 Response、Content-Type 与 HTTP 状态。
4. 本地检查无误再推送。最后一行会更新公网网站。

```sh
npm test
npm run verify -- http://127.0.0.1:4173/RONI_BLOG/
git diff
git add src/pages.mjs src/layout.mjs
git diff --cached
git commit -m "更新个人介绍"
git push origin main
```

本机已为该仓库设置 HTTPS 拉取、SSH 推送。`git remote -v` 可以看到两个 URL 指向同一个仓库。陌生电脑需要先配置自己的 [GitHub SSH 访问](https://docs.github.com/zh/authentication/connecting-to-github-with-ssh)。

等第二次运行中的部署步骤完成，执行以下检查。

```sh
git rev-parse HEAD
npm run verify
swift examples/ReadBlog.swift
```

`verify` 会检查主页、后台、脚本、样式、第一篇文章和数据文件。对比 `revision` 和本地提交号，再用手机切到蜂窝网络访问。这个过程把「Git 推上去了」「云端构建成功」「读者拿到了新文件」分成了三个能单独验证的结果。

<a id="ops"></a>
## 3. 排错和回滚

| 现象 | 先查什么 | 下一步 |
| --- | --- | --- |
| 首次进入页面 404 | 地址是否包含 `/RONI_BLOG/` | 看 Pages 设置和 `site / deploy`。不要改账号根站点 |
| 触发器成功但没有新版 | 查看第二条工作流 | 在失败的第一个步骤看日志。修复后重跑 main 的触发器 |
| 线上旧、本地新 | `health.json?check=时间戳` 的版本与 `git rev-parse HEAD` | 版本一致时检查浏览器或 CDN 缓存。临时禁用浏览器缓存刷新 |
| 文章没上首页 | Issue 创建者、标题、正文、状态 | 必须由站长创建，保留前缀和空格，正文非空且 Issue 开放。检查第二次运行 |
| 本地云端构建 403 | GitHub API 的权限和频率限制 | 用 `npm run build` 离线练习。可等限额重置，或使用仅具备读取权限的 `GITHUB_TOKEN`。云端有自己的临时令牌 |
| 外部动态消失 | 构建日志里的「订阅源暂时不可用」 | 检查源是否换地址、重定向或超过大小限制，修正后手动运行 |
| 本机访问正常，朋友打不开 | 复测完整 HTTPS 地址，并区分 DNS、连接和 HTTP 状态 | 分别试 Wi-Fi、蜂窝网络和多地拨测。网页、GitHub 登录、GitHub API 是不同请求 |

撤回一篇新闻时关闭 Issue。撤回一次代码变更时，先运行 `git status` 和 `git log -5 --oneline`，确认工作区干净，再用 `git revert 要撤销的提交号` 创建反向提交，推送 main 并重新验证。源码回滚不会恢复后来修改过的 Issue 或外部源。

<a id="next"></a>
## 4. 国内访问与下一阶段

2026-12-20 的[阿里云 HTTP 拨测](https://boce.aliyun.com/detect/http/e0be5400b346456c80a63f05777a38b0)覆盖 145 个节点，剔除 1 个香港节点后，大陆 144 个节点中 140 个返回 200。江苏南通电信、浙江杭州电信、湖北武汉联通、上海阿里巴巴 4 个节点的工具状态为 610。成功节点耗时中位数约 0.81 秒，28 个超过 3 秒。这是首页 HTML 的单次结果，没有覆盖全部资源、后台登录或全天稳定性。可到[阿里云拨测](https://boce.aliyun.com/detect/http)重新输入本站完整地址。

**先保持零成本。** 当前站点使用平台子域名和 HTTPS。文章、样式和脚本均从本站提供。其他平台也有免费额度，但要注意默认域名能否公开长期使用。例如 [EdgeOne Pages 的默认域名](https://edgeone.cloud.tencent.com/pages/document/162936836982489088)对大陆访问有限制，[CloudBase 的默认域名](https://docs.cloudbase.net/service/introduce)用于开发测试。

**将来购买域名时**，以 `blog.example.com` 为例，先按 [GitHub 指引验证域名所有权](https://docs.github.com/zh/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages)，再在仓库 Settings → Pages 填 Custom domain，随后给 DNS 的 `blog` 添加 CNAME，目标为 `wanqingrongruo.github.io`，不带协议和仓库路径。等证书可用后开启 Enforce HTTPS。修改 [siteURL](../src/site.mjs)、Swift 示例、文章示例和文档中的旧链接，检查旧链接跳转、RSS、永久标识及缓存。更换主机名可能使阅读器把文章重新识别为新条目。[GitHub 域名配置说明](https://docs.github.com/zh/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)

**更看重大陆稳定性时**，单独换域名不能确保线路改善。可以评估使用有大陆节点的静态托管或 CDN，先按供应商指引核对备案等要求，再把同一份 dist 部署过去。用同一批节点对比，再决定是否切换 DNS。当前没有购买、备案或绑定任何独立域名。

**下一轮全栈练习**可以保留网页和 Swift 客户端，自己用 Node.js 写 `GET /api/posts`、`POST /api/posts`，先在本机接 SQLite。把文章拆成 `id / slug / title / body / status / published_at`，用唯一约束防重复发布。为管理端加入登录、授权、仅作者可见草稿和测试，验证未登录写入返回 401、读者无法读到草稿。再部署到支持服务端程序和持久化数据库的平台。Pages 仍可负责前端。
