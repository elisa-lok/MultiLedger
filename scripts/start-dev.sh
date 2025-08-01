#!/bin/bash

# 开发环境启动脚本

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 函数定义
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 检查依赖
check_dependencies() {
    log_info "检查系统依赖..."
    
    # 检查 Go
    if ! command -v go &> /dev/null; then
        log_error "Go 未安装，请先安装 Go 1.21+"
        exit 1
    fi
    
    # 检查 Node.js
    if ! command -v node &> /dev/null; then
        log_error "Node.js 未安装，请先安装 Node.js 18+"
        exit 1
    fi
    
    # 检查 PostgreSQL
    if ! command -v psql &> /dev/null; then
        log_error "PostgreSQL 未安装，请先安装 PostgreSQL 13+"
        exit 1
    fi
    
    log_success "所有依赖检查通过"
}

# 检查数据库连接
check_database() {
    log_info "检查数据库连接..."
    
    # 从环境变量或默认值获取数据库信息
    DB_HOST=${DB_HOST:-localhost}
    DB_PORT=${DB_PORT:-5432}
    DB_USER=${DB_USER:-accounting_user}
    DB_NAME=${DB_NAME:-multi_currency_accounting}
    
    # 测试数据库连接
    if ! PGPASSWORD=accounting_password psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "SELECT 1;" &> /dev/null; then
        log_error "数据库连接失败，请检查："
        echo "  1. PostgreSQL 服务是否运行"
        echo "  2. 数据库和用户是否已创建"
        echo "  3. 连接参数是否正确"
        echo ""
        echo "创建数据库和用户的命令："
        echo "  psql postgres"
        echo "  CREATE USER accounting_user WITH PASSWORD 'accounting_password';"
        echo "  CREATE DATABASE multi_currency_accounting OWNER accounting_user;"
        echo "  GRANT ALL PRIVILEGES ON DATABASE multi_currency_accounting TO accounting_user;"
        exit 1
    fi
    
    log_success "数据库连接正常"
}

# 设置后端环境
setup_backend() {
    log_info "设置后端环境..."
    
    cd backend
    
    # 检查 .env 文件
    if [ ! -f ".env" ]; then
        log_warning ".env 文件不存在，从示例文件创建..."
        cp .env.example .env
        log_info "请编辑 backend/.env 文件配置数据库连接等信息"
    fi
    
    # 下载依赖
    log_info "下载 Go 依赖..."
    go mod download
    
    # 创建日志目录
    mkdir -p logs
    
    cd ..
    log_success "后端环境设置完成"
}

# 设置前端环境
setup_frontend() {
    log_info "设置前端环境..."
    
    cd frontend
    
    # 检查 .env 文件
    if [ ! -f ".env" ]; then
        log_warning ".env 文件不存在，从示例文件创建..."
        cp .env.example .env
    fi
    
    # 安装依赖
    if [ ! -d "node_modules" ]; then
        log_info "安装 npm 依赖..."
        npm install
    else
        log_info "检查 npm 依赖更新..."
        npm install
    fi
    
    cd ..
    log_success "前端环境设置完成"
}

# 启动后端服务
start_backend() {
    log_info "启动后端服务..."
    
    cd backend
    
    # 后台启动后端服务
    nohup go run cmd/main.go > ../logs/backend.log 2>&1 &
    BACKEND_PID=$!
    echo $BACKEND_PID > ../tmp/backend.pid
    
    cd ..
    
    # 等待后端启动
    log_info "等待后端服务启动..."
    for i in {1..30}; do
        if curl -s http://localhost:8080/health > /dev/null 2>&1; then
            log_success "后端服务启动成功 (PID: $BACKEND_PID)"
            return 0
        fi
        sleep 1
    done
    
    log_error "后端服务启动失败，请检查日志: logs/backend.log"
    return 1
}

# 启动前端服务
start_frontend() {
    log_info "启动前端服务..."
    
    cd frontend
    
    # 后台启动前端服务
    nohup npm start > ../logs/frontend.log 2>&1 &
    FRONTEND_PID=$!
    echo $FRONTEND_PID > ../tmp/frontend.pid
    
    cd ..
    
    # 等待前端启动
    log_info "等待前端服务启动..."
    for i in {1..60}; do
        if curl -s http://localhost:3000 > /dev/null 2>&1; then
            log_success "前端服务启动成功 (PID: $FRONTEND_PID)"
            return 0
        fi
        sleep 1
    done
    
    log_error "前端服务启动失败，请检查日志: logs/frontend.log"
    return 1
}

# 显示服务状态
show_status() {
    echo ""
    echo "=================================================="
    echo "🚀 Multi-Currency Accounting 开发环境已启动"
    echo "=================================================="
    echo ""
    echo "📱 前端应用: http://localhost:3000"
    echo "🔧 后端API:  http://localhost:8080"
    echo "📊 健康检查: http://localhost:8080/health"
    echo "📈 监控指标: http://localhost:8080/api/monitoring/metrics"
    echo ""
    echo "📝 日志文件:"
    echo "  - 后端日志: logs/backend.log"
    echo "  - 前端日志: logs/frontend.log"
    echo ""
    echo "🛑 停止服务: ./scripts/stop-dev.sh"
    echo "=================================================="
}

# 清理函数
cleanup() {
    log_info "清理临时文件..."
    if [ -f "tmp/backend.pid" ]; then
        BACKEND_PID=$(cat tmp/backend.pid)
        if kill -0 $BACKEND_PID 2>/dev/null; then
            kill $BACKEND_PID
        fi
        rm tmp/backend.pid
    fi
    
    if [ -f "tmp/frontend.pid" ]; then
        FRONTEND_PID=$(cat tmp/frontend.pid)
        if kill -0 $FRONTEND_PID 2>/dev/null; then
            kill $FRONTEND_PID
        fi
        rm tmp/frontend.pid
    fi
}

# 主函数
main() {
    echo "🚀 启动 Multi-Currency Accounting 开发环境"
    echo ""
    
    # 创建必要的目录
    mkdir -p logs tmp
    
    # 设置错误处理
    trap cleanup EXIT
    
    # 执行启动步骤
    check_dependencies
    check_database
    setup_backend
    setup_frontend
    
    # 启动服务
    if start_backend && start_frontend; then
        show_status
        
        # 保持脚本运行
        log_info "按 Ctrl+C 停止所有服务"
        while true; do
            sleep 1
        done
    else
        log_error "服务启动失败"
        cleanup
        exit 1
    fi
}

# 运行主函数
main "$@"