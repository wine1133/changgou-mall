# 兔南畅购商城 TUNAN CHANGGOU MALL

[![CI](https://github.com/wine1133/changgou-mall/actions/workflows/ci.yml/badge.svg)](https://github.com/wine1133/changgou-mall/actions/workflows/ci.yml)
[![Deploy GitHub Pages](https://github.com/wine1133/changgou-mall/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/wine1133/changgou-mall/actions/workflows/deploy-pages.yml)

一个可直接运行、可上云体验的 B2C 全栈电商项目。围绕《兔南畅购项目 day01》的业务范围，完整实现了品牌增删改查、商品管理、购物车、订单、会员、地址、评价与运营后台。

> 文档中的课程要求被当作需求资料使用；本项目是独立实现的可运行版本。

## 快速体验

### 本地一键启动

Windows 用户双击 `一键启动.bat`。脚本会自动安装依赖、构建前端、启动服务并打开浏览器。

也可以执行：

```bash
npm install
npm run build
npm start
```

打开 <http://localhost:3001>。

### 一键部署上云

Windows 用户双击 `一键部署上云.bat`。脚本会构建 Vercel Build Output 并发布到免登录临时部署，终端会输出：

- 线上体验地址
- `claimUrl` 认领地址
- 部署有效期

长期使用请及时打开 `claimUrl` 认领到自己的 Vercel 账户，再接入持久化数据库。

## 演示账号

| 身份 | 账号 | 密码 | 入口 |
| --- | --- | --- | --- |
| 普通用户 | `demo` | `demo123` | 首页登录 |
| 管理员 | `admin` | `admin123` | 登录后进入管理后台 |

## 界面预览

![兔南畅购商城首页](docs/screenshots/home-desktop.png)

![品牌管理后台](docs/screenshots/admin-brands.png)

![商品管理](docs/screenshots/admin-products.png)

![移动端首页](docs/screenshots/home-mobile.png)

## 功能清单

- 首页：分类导航、自动轮播、会员面板、限时好价、品牌好友、个性化推荐
- 商品：分类筛选、关键词搜索、综合/销量/价格/评分排序、分页
- 商品详情：商品故事、规格参数、店铺信息、评价、收藏、数量选择、立即购买
- 账户：注册登录、个人资料、收货地址增删改查
- 交易：购物车选择、数量调整、满减与包邮计算、订单创建、模拟支付、取消订单、确认收货
- 互动：商品收藏、已购评价、协同行为推荐
- 品牌：查询全部、按 ID 查询、新增、修改、删除、条件查询、分页查询
- 后台：经营统计、商品新增/编辑/下架、品牌管理、订单状态管理
- 适配：桌面、平板和手机端响应式布局

## 技术栈

- 前端：React 18、React Router、Vite、Lucide Icons、原生 CSS
- 后端：Node.js 22、Express、JWT、bcryptjs
- 数据库：SQLite（`node:sqlite`），同时提供 MySQL 8.0 数据模型
- 部署：Vercel Build Output API、GitHub Actions + GitHub Pages

## 项目结构

```text
src/                       React 前台与运营后台
server/app.js              Express API、鉴权与业务逻辑
server/db.js               SQLite 建表、种子数据与推荐数据
server/auth.js             JWT 签发与鉴权中间件
database/schema.sql        SQLite 数据库结构
database/mysql-changgou.sql MySQL 8.0 数据模型
api/index.js               Vercel Serverless 入口
scripts/                   构建、部署与数据库结构导出
public/brands/             兔南畅购品牌视觉素材
public/images/             本地商品图片
docs/screenshots/          界面截图
```

## 数据库

运行中的演示服务会自动创建 `data/changgou-mall.db`。核心表包括：

- `tb_brand`：品牌
- `tb_type`：商品分类
- `tb_merchant`：店铺
- `tb_product`：商品
- `tb_user`：用户
- `tb_cart`：购物车
- `tb_address`：收货地址
- `tb_order` / `tb_order_item`：订单与订单明细
- `tb_comment`：商品评价

导出当前 SQLite 结构：

```bash
npm run db:schema
```

重置演示数据库：

```bash
npm run db:reset
```

MySQL 环境可直接导入：

```bash
mysql -u root -p < database/mysql-changgou.sql
```

## 品牌 API

### 课程兼容接口

| 方法 | 地址 | 说明 |
| --- | --- | --- |
| GET | `/api/brand` | 查询全部品牌 |
| GET | `/api/brand/:id` | 根据 ID 查询 |
| POST | `/api/brand` | 新增品牌，管理员 |
| PUT | `/api/brand/:id` | 修改品牌，管理员 |
| DELETE | `/api/brand/:id` | 删除品牌，管理员 |
| POST | `/api/brand/search` | 条件查询 |
| POST | `/api/brand/search/:page/:size` | 条件 + 分页查询 |

兼容接口使用 `{ flag, code, message, data }` 返回结构，状态码沿用课程中的 `20000`、`20001`、`20005`、`20006` 约定。

### 前端管理接口

| 方法 | 地址 | 说明 |
| --- | --- | --- |
| GET | `/api/brands` | 前台品牌列表 |
| GET | `/api/admin/brands` | 后台品牌列表 |
| POST | `/api/admin/brands` | 新增品牌 |
| PUT | `/api/admin/brands/:id` | 修改品牌 |
| DELETE | `/api/admin/brands/:id` | 删除品牌 |

## 常用命令

```bash
npm run dev          # 前端 5173 + 后端 3001 开发模式
npm run build        # 构建前端
npm start            # 生产模式启动，访问 3001
npm run db:reset     # 重置并重新生成演示数据
npm run db:schema    # 重新导出 SQLite 数据库结构
npm run build:vercel # 生成 Vercel 部署产物
npm run deploy       # 一键部署到 Vercel 临时环境
```

## GitHub Pages

仓库包含 `.github/workflows/deploy-pages.yml`。推送到 `main` 后会自动构建并部署静态站点。

GitHub Pages 是静态托管，不负责运行 Express 后端。因此 Pages 版本开启 `VITE_DEMO_MODE=true`，使用内置种子数据与浏览器 `localStorage` 持久化，品牌 CRUD、购物车和后台操作都可以直接点击体验。

需要多用户、真实服务端持久化时，请使用 Vercel 全栈地址，或自行设置：

```text
VITE_DEMO_MODE=false
VITE_API_BASE=https://your-api.example.com/api
```

## 说明

- 支付为演示流程，不接入真实支付渠道，不产生实际扣款。
- 本地 SQLite 使用 `data/changgou-mall.db` 持久化；Vercel 临时部署使用实例级临时数据库，适合功能演示。
- 长期运营建议认领 Vercel 项目后接入 Turso、Neon、Supabase 或独立 MySQL。
- 商品图片使用本地化的演示素材，仅用于项目展示。
