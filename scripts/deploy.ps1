$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root
$env:ComSpec = 'C:\Windows\System32\cmd.exe'
$env:PATH = "C:\Windows\System32;$env:PATH"

Write-Host '[1/4] 安装依赖...' -ForegroundColor Cyan
npm install
if ($LASTEXITCODE -ne 0) { throw '依赖安装失败' }

Write-Host '[2/4] 构建前端...' -ForegroundColor Cyan
npm run build
if ($LASTEXITCODE -ne 0) { throw '前端构建失败' }

Write-Host '[3/4] 生成 Vercel 部署产物...' -ForegroundColor Cyan
node scripts/build-vercel.mjs
if ($LASTEXITCODE -ne 0) { throw '部署产物生成失败' }

Write-Host '[4/4] 发布到 Vercel...' -ForegroundColor Cyan
npx --yes vercel@latest deploy --prebuilt --temporary --yes --verify
if ($LASTEXITCODE -ne 0) { throw '云端发布失败' }

Write-Host ''
Write-Host '部署完成。请保留上方输出的网址和 claimUrl；认领后可长期使用。' -ForegroundColor Green
