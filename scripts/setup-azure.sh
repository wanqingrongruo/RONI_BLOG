#!/usr/bin/env bash
# 只创建本博客的免费静态网站。请在本机运行，禁止通过 bash -x 打印部署令牌。
set +x
set -euo pipefail
export PATH="$PATH:$HOME/.cache/roni-blog/azure-cli/bin:$HOME/.cache/roni-blog/bin"
export AZURE_CORE_COLLECT_TELEMETRY=no
repo=wanqingrongruo/RONI_BLOG
group=rg-roni-blog
app=roni-blog
region=${AZURE_REGION:-eastasia}
environment=azure-blog
endpoint="repos/$repo/environments/$environment"

fail() { printf '%s\n' "$*" >&2; exit 1; }
prepare_github() {
  local found policies
  command -v gh >/dev/null || fail '请先安装 GitHub CLI 并完成 gh auth login。'
  [[ "$(gh api "repos/$repo" --jq .permissions.admin)" == true ]] || fail '需要此仓库的管理员登录 GitHub CLI。'
  found=$(gh api "repos/$repo/environments" --paginate --jq '.environments[].name')
  if ! grep -Fxq "$environment" <<< "$found"; then
    gh api -X PUT "$endpoint" --silent --input - <<'JSON'
{"deployment_branch_policy":{"protected_branches":false,"custom_branch_policies":true}}
JSON
  fi
  policies=$(gh api "$endpoint/deployment-branch-policies" --paginate --jq '.branch_policies[] | .type + ":" + .name')
  if [[ -z "$policies" ]]; then
    gh api -X POST "$endpoint/deployment-branch-policies" -f name=gh-pages -f type=branch --silent
    policies=$(gh api "$endpoint/deployment-branch-policies" --paginate --jq '.branch_policies[] | .type + ":" + .name')
  fi
  [[ "$policies" == 'branch:gh-pages' ]] || fail 'azure-blog 的部署规则和预期不同，请先核对。'
  echo 'GitHub 环境 azure-blog 已就绪，只允许 gh-pages 分支部署。'
}

case "${1:-}" in
  prepare-github) prepare_github; exit 0 ;;
  create|connect) ;;
  *) fail '用法：npm run setup:azure -- prepare-github | create | connect' ;;
esac
command -v az >/dev/null || fail '请先安装 Azure CLI 并运行 az login。'
# az login --allow-no-subscriptions 也可能给出 Enabled，此时 id 就是目录 ID。
subscription=$(az account list --refresh \
  --query "[?isDefault && state=='Enabled' && id!=tenantId && cloudName=='AzureCloud'].id | [0]" -o tsv) || fail '请先完成 az login。'
[[ "$subscription" =~ ^[0-9a-fA-F-]{36}$ ]] || fail '当前默认账号只有身份目录或没有可用的 Azure 全球版订阅。请在门户的「订阅」中确认状态，再用 az login 选择已启用的订阅。'
echo "当前订阅末四位 ${subscription: -4}，资源组 ${group}，应用 ${app}。"
if [[ "$1" == create ]]; then
  exists=$(az group exists -n "$group" --subscription "$subscription" -o tsv)
  if [[ "$exists" == false ]]; then
    az group create -n "$group" -l "$region" --tags project="$repo" --subscription "$subscription" -o none
  fi
  owner=$(az group show -n "$group" --query tags.project --subscription "$subscription" -o tsv)
  [[ "$owner" == "$repo" ]] || fail '已有的同名资源组没有博客项目标记，已停止以免修改其他项目。'
  count=$(az staticwebapp list -g "$group" --subscription "$subscription" --query "length([?name=='$app'])" -o tsv)
  if [[ "$count" == 0 ]]; then
    az staticwebapp create -g "$group" -n "$app" -l "$region" --sku Free \
      --tags project="$repo" --subscription "$subscription" -o none
  fi
fi

site=(-g "$group" -n "$app" --subscription "$subscription")
[[ "$(az staticwebapp show "${site[@]}" --query sku.name -o tsv)" == Free ]] || fail '应用不存在或不是 Free 计划，已停止。'
[[ "$(az staticwebapp show "${site[@]}" --query tags.project -o tsv)" == "$repo" ]] || fail '该静态网站不属于此项目。'
hostname=$(az staticwebapp show "${site[@]}" --query defaultHostname -o tsv)
[[ "$hostname" =~ ^[a-z0-9.-]+\.azurestaticapps\.net$ ]] || fail '尚未返回有效的默认域名。'
echo "Azure Free 地址 https://$hostname/"
if [[ "$1" == create ]]; then
  echo '下一步运行 npm run setup:azure -- connect 配置发布，当前可能仍是默认欢迎页。'
  exit 0
fi

prepare_github

# 只经 stdin 传给 gh，令牌不会作为命令行参数或仓库文件保存。
token=$(az staticwebapp secrets list "${site[@]}" --query properties.apiKey -o tsv)
[[ -n "$token" && "$token" != null ]] || fail '未能读取 Azure 部署令牌。'
printf '%s' "$token" | gh secret set AZURE_STATIC_WEB_APPS_API_TOKEN --env "$environment" --repo "$repo"
unset token
gh variable set AZURE_SITE_URL --body "https://$hostname/" --repo "$repo"
gh workflow run publish.yml --ref main --repo "$repo"
echo "已触发发布。查看 https://github.com/$repo/actions 中的 site / azure。"
