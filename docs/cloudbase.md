# 把现有博客放到腾讯云 CloudBase 测试

先用手动上传了解静态网站托管，再把上传和验证交给 GitHub Actions。已经能打开首页，可以直接跳到第五节。整个练习沿用同一个体验环境，保留 GitHub Pages 和 Azure 的自动发布。

## 一、找到测试环境

1. 登录 [CloudBase 控制台](https://tcb.cloud.tencent.com/dev)。腾讯云要求完成实名认证。首次开通可能需要你本人阅读服务条款并授权服务角色。
2. 先查看已有环境。如果已有空闲的免费体验环境，不必再建。若没有，查看「新建环境」，只选明确标为免费体验、实付 0 元且没有后续自动扣费的选项。可用时填写别名 `roni-blog-test`，选择中国大陆区域，例如上海。只有付费套餐时先退出。
3. 进入环境「概览」，记下**环境 ID** 和**地域**。环境 ID 可能比别名长，命令行需要完整 ID。它决定上传到哪里。登录凭据决定谁有权上传。请勿把腾讯云密钥写进网页、Git 或聊天。
4. 找到「静态网站托管」→「文件管理」。如果已有其他网站，先别上传，避免同名文件被覆盖。此次不会改动已有数据库、云函数或其他项目。

一个云开发账号的免费体验环境有数量和资源限制。实际可用性、额度和到期时间看控制台。[腾讯云价格与免费体验说明](https://cloud.tencent.com/document/product/876/75213) · [环境创建文档](https://docs.cloudbase.net/quick-start/create-env)

## 二、先认识要上传的文件

当前 Mac 上的 `dist-cloudbase/` 来自[一次成功的构建](https://github.com/wanqingrongruo/RONI_BLOG/actions/runs/50612307784)的静态文件包。它只包含发布所需的文件。用终端查看。

```zsh
cd ~/Desktop/me/blog
ls dist-cloudbase
cat dist-cloudbase/health.json
```

`index.html` 是首页，`posts/` 里是文章，`api/posts.json` 给 App 和搜索功能读取。原站的绝对文章地址、RSS 订阅链接和发布后台保持原样。**在测试站通过 GitHub 创建真实的发文 Issue 会影响正式博客。** 只体验编辑器时，请用预览。

## 三、挑一种方式上传到空环境

### 第一次可用控制台

在「静态网站托管」的文件管理中上传 `dist-cloudbase/` **里面的文件与子目录**，保留子目录结构。若使用压缩包，请先解压。完成后，检查根目录能直接看见 `index.html`，没有额外的 `dist-cloudbase` 目录。默认索引文档用 `index.html`。

### 用命令行复现

本机把腾讯云官方 CLI 安装在用户缓存目录。新终端先执行第一行。已登录可跳过第二行。如果看到选择套餐或开通服务页面，先核对是否是免费体验版。

```zsh
export PATH="$HOME/.cache/roni-blog/cloudbase/node_modules/.bin:$PATH"
tcb login --flow web
tcb env list
```

在同一个终端，把下面的占位符换成选定的完整环境 ID。先查询网站和文件列表，查看地址、状态及是否为空。命令以国内上海环境为例，其他地域按控制台选择相应地域。

```zsh
cd ~/Desktop/me/blog
ENV_ID='替换为实际环境ID'
tcb hosting detail -e "$ENV_ID"
tcb hosting list -e "$ENV_ID"
```

**下一行会上传文件，覆盖同名文件。** 仅用于你确认过的专用测试环境。不要使用项目根目录作为上传路径。

```zsh
tcb hosting deploy ./dist-cloudbase -e "$ENV_ID" --verify
```

`--verify` 校验上传结果。它不会把后续 Git 提交自动同步到腾讯云。下次想从本地源码构建测试页时，运行 `npm run build`，再将上述命令中的目录换成 `./dist`。本地默认只包含示例文章；要同步 GitHub Issues 和外部订阅可使用 `npm run build:cloud`，必须等构建成功再上传。[腾讯云静态托管快速开始](https://docs.cloudbase.net/hosting/quick-start)

## 四、打开网站验证

从静态托管页面复制 HTTPS 默认域名。访问时可能先显示[腾讯云的访问提示页](https://docs.cloudbase.net/service/alias)，确认域名后按提示继续。默认域名只用于开发测试，存在频率限制。若接口返回提示页，不能将提示页的 HTTP 200 当成博客上线成功。

| 用浏览器打开 | 预期结果 |
| --- | --- |
| `/` | Roni 的博客，样式和图片能加载 |
| `/posts/first-deploy/` | 打开一篇文章，刷新后仍能查看 |
| `/admin/` | 点「预览」可切换到预览状态，无需发布 |
| `/health.json` | 版本和本地文件一致 |
| `/api/posts.json` 和 `/feed.xml` | 文章列表及订阅 XML |

可在项目目录运行以下检查，用真实的默认地址替换示例，末尾保留斜杠。

```zsh
npm run verify -- 'https://你的默认域名/' --snapshot dist-cloudbase
```

若用了新构建的 `dist/`，验证目录也相应改为 `dist`。默认域名的访问提示、缓存或资源响应类型可能使验证失败。此时先核对响应内容和文件路径，避免反复上传。

## 五、让 GitHub Actions 接手上传

把 `dist/` 想成 Xcode 构建出的安装包。GitHub 提供一台临时机器执行构建，CloudBase 托管构建好的 HTML、CSS、JavaScript 和数据文件。这里无需购买或维护虚拟机。

```mermaid
flowchart TD
  A[main 推送、站长发文、定时或手动触发] --> B[调度 gh-pages 分支的发布入口]
  B --> C[获取 main 代码、运行测试、同步文章和订阅]
  C --> D[打包 dist/]
  D --> E[GitHub Pages]
  D --> F[调整链接后上传 Azure]
  D --> G[CloudBase CLI 上传到网站根目录]
  G --> H[验证默认域名、版本、文章和 RSS]
```

### 第一步 · 限制谁可以部署

打开仓库 [Settings → Environments](https://github.com/wanqingrongruo/RONI_BLOG/settings/environments)，查看 `cloudbase-blog`。在 Deployment branches and tags 选择 Selected branches and tags，只允许分支 `gh-pages`。这个 GitHub 环境负责保管凭据和限制发布来源。腾讯云环境负责存放网站文件。

日常提交仍推到 `main`。[触发工作流](../.github/workflows/publish.yml)调度 `gh-pages` 上的入口，入口调用 main 上的[构建与部署工作流](../.github/workflows/build.yml)。发布任务会下载构建好的 `github-pages` 包，无需自己向 `gh-pages` 推送网页。

### 第二步 · 授权一个腾讯云测试环境

1. 在 CloudBase 选中博客专用环境，依次打开「环境管理 → 环境配置 → API Key 配置 → 服务端 API Key」，创建名为 `github-roni-blog` 的密钥。可选有效期时建议测试先用 30 天，到期前轮换。
2. 在 GitHub 的 `cloudbase-blog` 内找到 **Environment secrets → Add environment secret**。Name 填 `CLOUDBASE_API_KEY`，Secret 粘贴刚复制的值并保存。只在这一步填写明文。
3. 服务端密钥有该环境的管理员权限。不要放入前端、仓库变量、Issue 或截图。无需创建腾讯云主账号 SecretId 和 SecretKey。工作流只在上传步骤读取它，在临时目录登录，只上传 `dist/` 里的内容。

参考 [CloudBase API Key 权限](https://docs.cloudbase.net/api-reference/webv3/api-key)、[CLI 登录](https://docs.cloudbase.net/cli-v1/login)和 [GitHub 部署环境](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)。

### 第三步 · 指定上传位置

到仓库 [Settings → Secrets and variables → Actions → Variables](https://github.com/wanqingrongruo/RONI_BLOG/settings/variables/actions)，查看两项 **Repository variables**。先配置网址，最后设置环境 ID 来启用部署。

| 变量 | 从哪里复制 | 作用 |
| --- | --- | --- |
| `CLOUDBASE_SITE_URL` | 静态网站托管 → 基础配置 → 默认域名，前面加 `https://`，末尾加 `/` | 部署完成后访问这个地址检查线上内容 |
| `CLOUDBASE_ENV_ID` | 腾讯云环境概览中的完整环境 ID，不能只填别名 | 决定 CLI 上传到哪里。删除此变量即可暂停后续腾讯云发布 |

### 第四步 · 手动跑一次，再观察自动发布

1. 打开 [Actions → 1 · 触发博客发布](https://github.com/wanqingrongruo/RONI_BLOG/actions/workflows/publish.yml)，点 **Run workflow**，选 `main` 并运行。更新密钥或变量本身不会触发发布。
2. 回到 [Actions 列表](https://github.com/wanqingrongruo/RONI_BLOG/actions)，按分支辨认两条记录。两条记录可能同名。`main` 上的 [dispatch 示例](https://github.com/wanqingrongruo/RONI_BLOG/actions/runs/50618026021) 成功仅代表调度完成。打开 `gh-pages` 上的[实际部署示例](https://github.com/wanqingrongruo/RONI_BLOG/actions/runs/50618043256)，展开 [site / cloudbase](https://github.com/wanqingrongruo/RONI_BLOG/actions/runs/50618043256/job/156189512259)，依次查看下载、上传和线上验证。
3. 打开默认域名下的 `/health.json`，核对 `revision` 是否等于本次构建实际取出的 main 提交号。上面那次部署的版本以 `8843f06` 开头。只改 Issue 时提交号不变，还要对照首页、文章和 `/feed.xml` 的内容。测试站沿用 Pages 的 RSS 文章链接，避免把临时域名发给订阅者。
4. 以后推送 main、站长发文或北京时间每天 09:23 的定时任务都会触发构建。定时执行可能延迟。更新内容会覆盖同名文件，控制台手动改过的同名文件也会被替换。

### 遇到问题先看哪一步

- **Skipped** 时检查 `CLOUDBASE_ENV_ID` 是否放在仓库 Variables，以及第二条运行的分支是否为 `gh-pages`。
- **登录失败** 时检查密钥类型、有效期、所属环境和 GitHub 环境名。轮换时先新建密钥，在 GitHub 更新并验证发布，再撤销旧密钥。
- **上传成功但验证失败** 时先看 `health.json` 和响应类型。默认域名提示页、缓存或限频都可能影响验证。线上检查会重试，避免反复手动上传。
- **旧文章仍可直接访问** 时检查文件管理。为保留原有文件，工作流没有开启 `--prune`。删除文章后需要单独核对旧路径，确认后再手动清理。最初上传的 `dist-cloudbase/` 子目录也不会被自动删除。
- **停止测试** 时删除 `CLOUDBASE_ENV_ID`，在腾讯云撤销专用 API Key 并删除 GitHub 环境中的相应密钥。暂停部署不会删除云端文件或关闭网站。
