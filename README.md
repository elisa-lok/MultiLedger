# Multi-Currency Accounting System

一个功能完整的多货币记账系统，支持多种货币、汇率转换、统计分析等功能。

## 🚀 功能特性

### 后端功能

- ✅ Go + Gin + GORM 架构
- ✅ PostgreSQL 数据库
- ✅ JWT 认证系统
- ✅ 多货币支持和汇率转换
- ✅ 账户管理和转账功能
- ✅ 交易记录和分类管理
- ✅ 数据统计和图表分析
- ✅ 缓存系统和性能优化
- ✅ 错误处理和日志系统
- ✅ 数据备份和恢复

### 前端功能

- ✅ React + Tailwind CSS
- ✅ 响应式设计
- ✅ 代码分割和懒加载
- ✅ 错误边界处理
- ✅ 性能监控
- ✅ 实时数据更新
- ✅ 图表统计展示

## 📋 系统要求

- Go 1.21+
- Node.js 18+
- PostgreSQL 13+
- Git

## 🛠️ 本地开发环境设置

### 1. 克隆项目

```bash
git clone <repository-url>
cd multi-currency-accounting
```

### 2. 数据库设置

#### 安装 PostgreSQL

```bash
# macOS
brew install postgresql
brew services start postgresql

# Ubuntu/Debian
sudo apt-get install postgresql postgresql-contrib
sudo systemctl start postgresql

# Windows
# 下载并安装 PostgreSQL 官方安装包
```

#### 创建数据库和用户

```bash
# 连接到 PostgreSQL
psql postgres

# 创建用户和数据库
CREATE USER accounting_user WITH PASSWORD 'accounting_password';
CREATE DATABASE multi_currency_accounting OWNER accounting_user;
GRANT ALL PRIVILEGES ON DATABASE multi_currency_accounting TO accounting_user;

# 退出
\q
```

### 3. 后端设置

#### 安装依赖

```bash
cd backend
go mod download
```

#### 环境配置

创建 `.env` 文件：

```bash
cp .env.example .env
```

编辑 `.env` 文件：

```env
PORT=8080
DATABASE_URL=postgres://accounting_user:accounting_password@localhost:5432/multi_currency_accounting?sslmode=disable
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
ENVIRONMENT=development

# 日志配置
LOG_LEVEL=debug
LOG_FORMAT=text
LOG_OUTPUT=both
LOG_FILE_PATH=logs/app.log

# 汇率 API 配置 (可选)
EXCHANGE_RATE_API_KEY=your-api-key
FIXER_API_KEY=your-fixer-api-key
```

#### 运行数据库迁移

```bash
go run cmd/main.go
```

### 4. 前端设置

#### 安装依赖

```bash
cd frontend
npm install
```

#### 环境配置

创建 `.env` 文件：

```bash
cp .env.example .env
```

编辑 `.env` 文件：

```env
REACT_APP_API_URL=http://localhost:8080/api
REACT_APP_ENVIRONMENT=development
```

## 🚀 启动项目

### 方式一：使用启动脚本（推荐）

```bash
# 在项目根目录
chmod +x scripts/start-dev.sh
./scripts/start-dev.sh
```

### 方式二：手动启动

#### 启动后端

```bash
cd backend
go run cmd/main.go
```

#### 启动前端

```bash
cd frontend
npm start
```

## 📱 访问应用

- 前端应用: http://localhost:3000
- 后端 API: http://localhost:8080
- API 文档: http://localhost:8080/swagger (如果配置了 Swagger)

## 🧪 运行测试

### 后端测试

```bash
cd backend
go test -v ./...
```

### 前端测试

```bash
cd frontend
npm test
```

### 集成测试

```bash
chmod +x scripts/run_integration_tests.sh
./scripts/run_integration_tests.sh
```

## 📊 性能监控

访问以下端点查看系统状态：

- 健康检查: http://localhost:8080/api/system/health
- 性能指标: http://localhost:8080/api/monitoring/metrics
- 缓存统计: http://localhost:8080/api/monitoring/cache/stats

## 🔧 开发工具

### 推荐的 VS Code 扩展

- Go (官方)
- ES7+ React/Redux/React-Native snippets
- Tailwind CSS IntelliSense
- Prettier - Code formatter
- ESLint

### 代码格式化

```bash
# Go 代码格式化
cd backend
go fmt ./...

# 前端代码格式化
cd frontend
npm run format
```

## 📁 项目结构

```
multi-currency-accounting/
├── backend/                 # Go 后端
│   ├── cmd/                # 应用入口
│   ├── internal/           # 内部包
│   │   ├── config/        # 配置
│   │   ├── database/      # 数据库
│   │   ├── handlers/      # HTTP 处理器
│   │   ├── middleware/    # 中间件
│   │   ├── models/        # 数据模型
│   │   ├── services/      # 业务逻辑
│   │   ├── utils/         # 工具函数
│   │   ├── cache/         # 缓存系统
│   │   └── monitoring/    # 监控系统
│   ├── migrations/        # 数据库迁移
│   └── tests/            # 测试文件
├── frontend/               # React 前端
│   ├── public/           # 静态文件
│   ├── src/              # 源代码
│   │   ├── components/   # React 组件
│   │   ├── pages/        # 页面组件
│   │   ├── utils/        # 工具函数
│   │   ├── hooks/        # 自定义 Hooks
│   │   └── styles/       # 样式文件
│   └── tests/            # 测试文件
└── scripts/               # 脚本文件
```

## 🐛 故障排除

### 常见问题

1. **数据库连接失败**

   - 检查 PostgreSQL 是否运行
   - 验证数据库连接字符串
   - 确认用户权限

2. **端口被占用**

   ```bash
   # 查找占用端口的进程
   lsof -i :8080
   lsof -i :3000

   # 终止进程
   kill -9 <PID>
   ```

3. **依赖安装失败**

   ```bash
   # 清理 Go 模块缓存
   go clean -modcache

   # 清理 npm 缓存
   npm cache clean --force
   ```

4. **前端构建失败**
   ```bash
   # 删除 node_modules 重新安装
   rm -rf node_modules package-lock.json
   npm install
   ```

## 📝 API 文档

### 认证端点

- `POST /api/auth/login` - 用户登录
- `POST /api/auth/register` - 用户注册
- `POST /api/auth/refresh` - 刷新令牌

### 账户管理

- `GET /api/accounts` - 获取账户列表
- `POST /api/accounts` - 创建账户
- `GET /api/accounts/:id` - 获取账户详情
- `PUT /api/accounts/:id` - 更新账户
- `DELETE /api/accounts/:id` - 删除账户
- `POST /api/accounts/transfer` - 账户转账

### 交易管理

- `GET /api/transactions` - 获取交易列表
- `POST /api/transactions` - 创建交易
- `GET /api/transactions/:id` - 获取交易详情
- `PUT /api/transactions/:id` - 更新交易
- `DELETE /api/transactions/:id` - 删除交易
- `GET /api/transactions/search` - 搜索交易

### 汇率服务

- `GET /api/exchange-rates` - 获取汇率
- `POST /api/exchange-rates/convert` - 货币转换
- `GET /api/exchange-rates/history` - 历史汇率

### 统计分析

- `GET /api/statistics/overview` - 概览统计
- `GET /api/statistics/trends` - 趋势分析
- `GET /api/statistics/categories` - 分类统计

## 🤝 贡献指南

1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打开 Pull Request

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

## 📞 支持

如果你遇到任何问题或有疑问，请：

1. 查看本文档的故障排除部分
2. 搜索现有的 Issues
3. 创建新的 Issue 描述问题

---

**Happy Coding! 🎉**
