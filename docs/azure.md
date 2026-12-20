# 第五课 · 让同一份博客发布到 GitHub Pages 和 Azure

目标是保留 [GitHub Pages](https://wanqingrongruo.github.io/RONI_BLOG/)，让 Azure Static Web Apps 也提供整站。保留当前文章、后台和自动订阅流程。两个地址分别测量，确认实际访问体验后再决定分享哪个。

```mermaid
flowchart LR
  A[代码推送 / 站长发文 / 定时刷新] --> B[Actions 拉取文章和外部订阅]
  B --> C[生成一次 dist]
  C --> D[GitHub Pages]
  C --> E[调整订阅与文章链接]
  E --> F[Azure Static Web Apps Free]
```

## 1. 登录并确认订阅

Azure 全球版需要一个可用订阅来放置资源。Static Web Apps 选择 Free，使用平台的 HTTPS 地址，无需购买域名。选择区域不会把网站锁定在当地机房，静态资源由 Azure 分发。可查阅微软的[免费计划说明](https://learn.microsoft.com/zh-cn/azure/static-web-apps/plans)和[配额](https://learn.microsoft.com/zh-cn/azure/static-web-apps/quotas)。

可以先在 [Azure 门户](https://portal.azure.com/) 顶部搜索「订阅」。目录用来确认你是谁，订阅决定你可以在哪里创建资源，Free 是某个网站的服务计划。即使已经通过微软登录和双重验证，也可能只有目录。此时请先确认右上角账号和目录正确。

如果确实没有订阅，新用户可在[微软官网](https://azure.microsoft.com/zh-cn/pricing/purchase-options/azure-account)选择「免费试用 Azure」。需要本人完成手机和银行卡验证，可能有临时预授权。试用结束或额度用尽后，若不转为即用即付，服务会停用。脚本不会开通或升级订阅。如果页面只提供即用即付，先保留 Pages 即可。

本机准备了独立的 Azure CLI 和 GitHub CLI。换电脑时按官方指引安装 [az](https://learn.microsoft.com/zh-cn/cli/azure/install-azure-cli-macos) 和 [gh](https://cli.github.com/)。下面第一行只给当前终端补充工具搜索路径。

```zsh
export PATH="$HOME/.cache/roni-blog/azure-cli/bin:$HOME/.cache/roni-blog/bin:$PATH"
az login --output none
az account list --refresh --query "[?id!=tenantId].{Name:name,State:state,Default:isDefault}" -o table
```

在浏览器完成登录。如果浏览器没有弹出，使用 `az login --use-device-code --output none`，只在微软页面输入自己终端刚生成的代码。上面的查询会过滤掉仅有目录权限的记录。如果没有输出，先检查订阅，也可先完成第 3 节的 GitHub 环境准备。新开通订阅后再运行一次 `az login`。账号有多个订阅时，执行 `az account set --subscription "你选的订阅名"`。确认选中的订阅已启用，且有创建资源组和网站的权限。

## 2. 创建 Free 静态站点

以下命令在项目根目录执行。可以在[配置脚本](../scripts/setup-azure.sh)里查看每一步对应的云端操作。

```zsh
npm run setup:azure -- create
```

- 资源组 `rg-roni-blog` 负责将本项目资源归在一起，默认区域为 `eastasia`。如果订阅限制区域，可在确认支持的区域后使用 `AZURE_REGION=westus2 npm run setup:azure -- create`。
- 应用 `roni-blog` 通过 `az staticwebapp create --sku Free` 创建。遇到同名的其他资源，脚本会停止。重复执行时可复用本项目已创建的免费站点。
- 脚本会打印默认 HTTPS 地址。在 Azure 门户的「静态 Web 应用」中打开它，确认概览页的计划为 Free。此时出现欢迎页面正常，下一步才会上传博客。

本次新订阅第一次创建时遇到了 `MissingSubscriptionRegistration`。如果错误指向 `Microsoft.Web`，在确认默认订阅正确后运行 `az provider register --namespace Microsoft.Web --wait`，再执行上面的创建命令。若提示无权限，请检查所选订阅和资源组访问权限。不要为解决权限问题切换付费 SKU。

## 3. 把发布权限交给 GitHub Actions

SSH 可以推送代码，配置环境密钥还需要仓库管理员授权。Mac 上按 ⌘ + 空格搜索「终端」，运行第 1 节的 `export PATH` 后即可使用 `gh`。如已登录，只需核对账号。首次登录会在终端显示一次性设备码，`--clipboard` 会同时复制它。根据提示按回车，在 [GitHub 官方设备页](https://github.com/login/device) 粘贴，确认应用为 GitHub CLI、账号为 `wanqingrongruo`。过期后重新运行登录命令即可。

```zsh
gh auth login --hostname github.com --web --clipboard --git-protocol ssh --skip-ssh-key
gh api user --jq .login
npm run setup:azure -- prepare-github
```

`prepare-github` 可以提前创建并检查环境。它不需要 Azure 订阅，不读取令牌，也不会触发部署。等第 2 节返回网站地址后，再执行接入命令。

```zsh
npm run setup:azure -- connect
```

`connect` 会在该仓库执行以下操作。

1. 复查 [azure-blog 部署环境](https://github.com/wanqingrongruo/RONI_BLOG/settings/environments)，缺失时自动创建。只允许 `gh-pages` 分支进入。本站由这个分支的工作流调用 main 上的构建任务。
2. 读取站点部署令牌并通过标准输入交给 `gh secret set`，保存在环境密钥 `AZURE_STATIC_WEB_APPS_API_TOKEN` 中。令牌不会写入项目。请勿在聊天、日志和提交里粘贴令牌，也不要在终端开启命令追踪。
3. 在 [Actions 仓库变量](https://github.com/wanqingrongruo/RONI_BLOG/settings/variables/actions)设置公开的 `AZURE_SITE_URL`，值为完整的默认 HTTPS 地址。
4. 自动触发一次 main 的发布任务。日后的代码更新、站长发文、定时拉取都会沿用双站发布。

如果改用网页配置，需在 GitHub Settings → Environments 创建同名环境和分支规则，把 Azure 门户「管理部署令牌」里的值放入上述 **Environment secret**。公开地址放在仓库级 **Variables**。随后在 Actions 手动运行「1 · 触发博客发布」。参考 [GitHub 环境密钥](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets)和[微软的预构建部署说明](https://learn.microsoft.com/zh-cn/azure/static-web-apps/build-configuration)。

## 4. 验证两个站点

到 [Actions](https://github.com/wanqingrongruo/RONI_BLOG/actions) 打开「2 · 构建并上线博客」。`site / build` 读取一次文章和 RSS，`site / deploy` 和 `site / azure` 分别部署。Azure 任务用[微软 SWA CLI](https://learn.microsoft.com/azure/static-web-apps/static-web-apps-cli-deploy) 将 `dist-azure` 上传到生产环境，只有上传步骤能读取部署密钥。尚未设置仓库变量时 Azure 会显示跳过，已有 Pages 不受影响。

上线后在浏览器网络面板检查 `editor.mjs`。若配置 `trailingSlash: always`，脚本会跳转到 `editor.mjs/`，导致相对导入的模块地址错误。本项目使用 `auto`，目录保留斜杠，文件直接返回 200。验证脚本会将意外的跳转视为失败。

两端的 `health.json` 应有相同的 `revision`、`posts` 和 `sources`。Azure 的文章 JSON、RSS 原文链接、订阅弹窗应指向 Azure，RSS 的 guid 和 HTML 的 canonical 则保留原站标识。后台最终提交仍使用 GitHub。浏览器草稿按站点隔离。

```zsh
AZURE_URL=$(gh variable get AZURE_SITE_URL --repo wanqingrongruo/RONI_BLOG)
npm ci
npm run verify
npm run verify -- "$AZURE_URL"
npm run compare -- "$AZURE_URL"
```

`compare` 先核对版本和内容数量，再在当前网络做五轮首页请求，输出成功率和中位数。它不会自动将本机网络当成中国大陆。若在本机预演目录结构，可先运行 `npm run build`、`npm run stage:azure -- "$AZURE_URL"` 和 `npm run preview:azure`，访问 [本地 Azure 预览](http://127.0.0.1:4174/)。

## 5. 做一次公平的国内测速

1. 用 [阿里云网络拨测](https://boce.aliyun.com/detect/http) 选择 HTTP → 对比检测。左边输入 `https://wanqingrongruo.github.io/RONI_BLOG/`，右边输入 Azure 实际默认站点根地址。两侧均用 HTTPS，末尾保留斜杠。
2. 选择相同的大陆区域、运营商和 HTTP 方法。待所有节点完成后，复制结果分享链接。按同一城市和运营商配对，剔除非大陆节点，分别统计 200 比例、成功请求中位数、P90 和超过 3 秒的数量。失败项保留在总分母中。
3. 最好在早晚不同时段复测。先看可用性，再看速度。单次首页 HTML 耗时不含图片、脚本和绘制，可以另外对比 `desk.webp` 以及手机 Safari 的实际加载体验。
4. 只有两个站点都通过内容校验后，再决定是否对外推荐 Azure 地址。迁移读者入口和绑定自有域名可以另行决定。

## 6. 暂停和恢复

删除 GitHub 的仓库变量 `AZURE_SITE_URL` 可以暂停后续 Azure 发布，GitHub Pages 保持正常。Azure 仍会提供最后一次已部署的版本。重新运行 connect 会恢复发布。如果部署令牌失效，在 Azure 中重置后再运行 connect 更新环境密钥。
