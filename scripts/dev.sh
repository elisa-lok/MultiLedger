#!/bin/bash

# 开发环境启动脚本

set -e

echo "启动多货币记账本开发环境..."

# 检查Docker是否可用
if ! command -v docker &> /dev/null; then
    echo "错误: Docker未安装，请先安装Docker"
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo "错误: Docker Compose未安装，请先安装Docker Compose"
    exit 1
fi

# 启动数据库
echo "启动数据库服务..."
./scripts/docker-db.sh start

# 等待数据库完全启动
echo "等待数据库就绪..."
sleep 5

# 启动后端服务
echo "启动后端服务..."
cd backend
go mod tidy
go run cmd/main.go &
BACKEND_PID=$!

# 等待后端启动
sleep 3

# 启动前端服务
echo "启动前端服务..."
cd ../frontend
if [ ! -d "node_modules" ]; then
    echo "安装前端依赖..."
    npm install
fi
npm start &
FRONTEND_PID=$!

echo ""
echo "🎉 开发环境已启动!"
echo ""
echo "服务地址:"
echo "  前端应用: http://localhost:3000"
echo "  后端API:  http://localhost:8080"
echo "  数据库:   localhost:5432"
echo "  PgAdmin:  http://localhost:5050 (可选)"
echo ""
echo "数据库连接信息:"
echo "  数据库: multi_currency_accounting"
echo "  用户:   accounting_user"
echo "  密码:   accounting_password"
echo ""
echo "按 Ctrl+C 停止所有服务"

# 清理函数
cleanup() {
    echo ""
    echo "正在停止服务..."
    
    # 停止后端和前端
    if [ ! -z "$BACKEND_PID" ]; then
        kill $BACKEND_PID 2>/dev/null || true
    fi
    if [ ! -z "$FRONTEND_PID" ]; then
        kill $FRONTEND_PID 2>/dev/null || true
    fi
    
    # 询问是否停止数据库
    echo ""
    read -p "是否停止数据库服务? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        ./scripts/docker-db.sh stop
    else
        echo "数据库服务保持运行"
    fi
    
    echo "开发环境已停止"
    exit 0
}

# 设置信号处理
trap cleanup INT TERM

# 等待用户中断
wait