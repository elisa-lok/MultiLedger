#!/bin/bash

# 项目状态检查脚本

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

# 检查系统依赖
check_system_dependencies() {
    echo "🔍 检查系统依赖..."
    echo ""
    
    # 检查 Go
    if command -v go &> /dev/null; then
        GO_VERSION=$(go version | awk '{print $3}')
        log_success "Go: $GO_VERSION"
    else
        log_error "Go: 未安装"
    fi
    
    # 检查 Node.js
    if command -v node &> /dev/null; then
        NODE_VERSION=$(node --version)
        log_success "Node.js: $NODE_VERSION"
    else
        log_error "Node.js: 未安装"
    fi
    
    # 检查 npm
    if command -v npm &> /dev/null; then
        NPM_VERSION=$(npm --version)
        log_success "npm: v$NPM_VERSION"
    else
        log_error "npm: 未安装"
    fi
    
    # 检查 PostgreSQL
    if command -v psql &> /dev/null; then
        PSQL_VERSION=$(psql --version | awk '{print $3}')
        log_success "PostgreSQL: $PSQL_VERSION"
    else
        log_error "PostgreSQL: 未安装"
    fi
    
    # 检查 Git
    if command -v git &> /dev/null; then
        GIT_VERSION=$(git --version | awk '{print $3}')
        log_success "Git: $GIT_VERSION"
    else
        log_error "Git: 未安装"
    fi
    
    echo ""
}

# 检查项目文件
check_project_files() {
    echo "📁 检查项目文件..."
    echo ""
    
    # 检查主要目录
    directories=("backend" "frontend" "scripts" "migrations")
    for dir in "${directories[@]}"; do
        if [ -d "$dir" ]; then
            log_success "目录: $dir/"
        else
            log_error "目录: $dir/ (缺失)"
        fi
    done
    
    # 检查重要文件
    files=("README.md" "QUICK_START.md" "backend/go.mod" "frontend/package.json")
    for file in "${files[@]}"; do
        if [ -f "$file" ]; then
            log_success "文件: $file"
        else
            log_error "文件: $file (缺失)"
        fi
    done
    
    # 检查脚本文件
    scripts=("scripts/start-dev.sh" "scripts/stop-dev.sh" "scripts/setup-database.sh")
    for script in "${scripts[@]}"; do
        if [ -f "$script" ]; then
            if [ -x "$script" ]; then
                log_success "脚本: $script (可执行)"
            else
                log_warning "脚本: $script (不可执行)"
            fi
        else
            log_error "脚本: $script (缺失)"
        fi
    done
    
    echo ""
}

# 检查环境配置
check_environment_config() {
    echo "⚙️  检查环境配置..."
    echo ""
    
    # 检查后端配置
    if [ -f "backend/.env" ]; then
        log_success "后端配置: backend/.env"
    else
        if [ -f "backend/.env.example" ]; then
            log_warning "后端配置: 需要从 .env.example 创建 .env"
        else
            log_error "后端配置: .env.example 缺失"
        fi
    fi
    
    # 检查前端配置
    if [ -f "frontend/.env" ]; then
        log_success "前端配置: frontend/.env"
    else
        if [ -f "frontend/.env.example" ]; then
            log_warning "前端配置: 需要从 .env.example 创建 .env"
        else
            log_error "前端配置: .env.example 缺失"
        fi
    fi
    
    echo ""
}

# 检查数据库连接
check_database_connection() {
    echo "🗄️  检查数据库连接..."
    echo ""
    
    # 数据库配置
    DB_HOST=${DB_HOST:-localhost}
    DB_PORT=${DB_PORT:-5432}
    DB_USER=${DB_USER:-accounting_user}
    DB_NAME=${DB_NAME:-multi_currency_accounting}
    
    # 检查 PostgreSQL 服务
    if pgrep -x "postgres" > /dev/null; then
        log_success "PostgreSQL 服务: 运行中"
    else
        log_error "PostgreSQL 服务: 未运行"
        return
    fi
    
    # 检查数据库连接
    if PGPASSWORD=accounting_password psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "SELECT 1;" &> /dev/null; then
        log_success "数据库连接: 正常"
    else
        log_error "数据库连接: 失败"
        log_info "请运行: ./scripts/setup-database.sh"
    fi
    
    echo ""
}

# 检查依赖安装
check_dependencies() {
    echo "📦 检查项目依赖..."
    echo ""
    
    # 检查后端依赖
    if [ -f "backend/go.mod" ]; then
        cd backend
        if go mod verify &> /dev/null; then
            log_success "后端依赖: 已安装且验证通过"
        else
            log_warning "后端依赖: 需要运行 go mod download"
        fi
        cd ..
    else
        log_error "后端依赖: go.mod 文件缺失"
    fi
    
    # 检查前端依赖
    if [ -f "frontend/package.json" ]; then
        if [ -d "frontend/node_modules" ]; then
            log_success "前端依赖: 已安装"
        else
            log_warning "前端依赖: 需要运行 npm install"
        fi
    else
        log_error "前端依赖: package.json 文件缺失"
    fi
    
    echo ""
}

# 检查服务状态
check_services_status() {
    echo "🚀 检查服务状态..."
    echo ""
    
    # 检查后端服务
    if curl -s http://localhost:8080/health > /dev/null 2>&1; then
        log_success "后端服务: 运行中 (http://localhost:8080)"
    else
        log_warning "后端服务: 未运行"
    fi
    
    # 检查前端服务
    if curl -s http://localhost:3000 > /dev/null 2>&1; then
        log_success "前端服务: 运行中 (http://localhost:3000)"
    else
        log_warning "前端服务: 未运行"
    fi
    
    # 检查进程
    if [ -f "tmp/backend.pid" ]; then
        BACKEND_PID=$(cat tmp/backend.pid)
        if kill -0 $BACKEND_PID 2>/dev/null; then
            log_info "后端进程: PID $BACKEND_PID"
        else
            log_warning "后端进程: PID 文件存在但进程不存在"
        fi
    fi
    
    if [ -f "tmp/frontend.pid" ]; then
        FRONTEND_PID=$(cat tmp/frontend.pid)
        if kill -0 $FRONTEND_PID 2>/dev/null; then
            log_info "前端进程: PID $FRONTEND_PID"
        else
            log_warning "前端进程: PID 文件存在但进程不存在"
        fi
    fi
    
    echo ""
}

# 检查日志文件
check_logs() {
    echo "📝 检查日志文件..."
    echo ""
    
    # 检查日志目录
    if [ -d "logs" ]; then
        log_success "日志目录: logs/"
        
        # 检查日志文件
        if [ -f "logs/backend.log" ]; then
            BACKEND_LOG_SIZE=$(du -h logs/backend.log | cut -f1)
            log_info "后端日志: logs/backend.log ($BACKEND_LOG_SIZE)"
        fi
        
        if [ -f "logs/frontend.log" ]; then
            FRONTEND_LOG_SIZE=$(du -h logs/frontend.log | cut -f1)
            log_info "前端日志: logs/frontend.log ($FRONTEND_LOG_SIZE)"
        fi
        
        if [ -f "backend/logs/app.log" ]; then
            APP_LOG_SIZE=$(du -h backend/logs/app.log | cut -f1)
            log_info "应用日志: backend/logs/app.log ($APP_LOG_SIZE)"
        fi
    else
        log_warning "日志目录: logs/ (不存在)"
    fi
    
    echo ""
}

# 显示建议操作
show_recommendations() {
    echo "💡 建议操作..."
    echo ""
    
    # 根据检查结果给出建议
    if ! command -v go &> /dev/null; then
        log_info "安装 Go: https://golang.org/dl/"
    fi
    
    if ! command -v node &> /dev/null; then
        log_info "安装 Node.js: https://nodejs.org/"
    fi
    
    if ! command -v psql &> /dev/null; then
        log_info "安装 PostgreSQL: https://www.postgresql.org/download/"
    fi
    
    if [ ! -f "backend/.env" ]; then
        log_info "创建后端配置: cp backend/.env.example backend/.env"
    fi
    
    if [ ! -f "frontend/.env" ]; then
        log_info "创建前端配置: cp frontend/.env.example frontend/.env"
    fi
    
    if ! PGPASSWORD=accounting_password psql -h localhost -U accounting_user -d multi_currency_accounting -c "SELECT 1;" &> /dev/null 2>&1; then
        log_info "设置数据库: ./scripts/setup-database.sh"
    fi
    
    if [ ! -d "frontend/node_modules" ]; then
        log_info "安装前端依赖: cd frontend && npm install"
    fi
    
    if ! curl -s http://localhost:8080/health > /dev/null 2>&1 && ! curl -s http://localhost:3000 > /dev/null 2>&1; then
        log_info "启动应用: ./scripts/start-dev.sh"
    fi
    
    echo ""
}

# 显示项目信息
show_project_info() {
    echo "=================================================="
    echo "📊 Multi-Currency Accounting System - 项目状态"
    echo "=================================================="
    echo ""
    echo "🔗 访问链接:"
    echo "  前端应用: http://localhost:3000"
    echo "  后端API:  http://localhost:8080"
    echo "  健康检查: http://localhost:8080/health"
    echo "  监控指标: http://localhost:8080/api/monitoring/metrics"
    echo ""
    echo "📚 文档:"
    echo "  README.md - 完整文档"
    echo "  QUICK_START.md - 快速启动指南"
    echo ""
    echo "🛠️  常用命令:"
    echo "  ./scripts/start-dev.sh - 启动开发环境"
    echo "  ./scripts/stop-dev.sh - 停止开发环境"
    echo "  ./scripts/setup-database.sh - 设置数据库"
    echo "  ./scripts/check-status.sh - 检查项目状态"
    echo ""
    echo "=================================================="
    echo ""
}

# 主函数
main() {
    show_project_info
    check_system_dependencies
    check_project_files
    check_environment_config
    check_database_connection
    check_dependencies
    check_services_status
    check_logs
    show_recommendations
    
    echo "✅ 状态检查完成！"
}

# 运行主函数
main "$@"