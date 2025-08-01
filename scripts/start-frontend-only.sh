#!/bin/bash

# 仅启动前端的脚本（用于测试）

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

# 检查 Node.js
check_nodejs() {
    if ! command -v node &> /dev/null; then
        log_error "Node.js 未安装，请先安装 Node.js 18+"
        exit 1
    fi
    
    if ! command -v npm &> /dev/null; then
        log_error "npm 未安装，请先安装 npm"
        exit 1
    fi
    
    log_success "Node.js 和 npm 检查通过"
}

# 安装依赖
install_dependencies() {
    log_info "检查前端依赖..."
    
    cd frontend
    
    if [ ! -d "node_modules" ]; then
        log_info "安装前端依赖..."
        npm install
    else
        log_info "依赖已存在，检查更新..."
        npm install
    fi
    
    cd ..
    log_success "前端依赖安装完成"
}

# 启动前端
start_frontend() {
    log_info "启动前端开发服务器..."
    
    cd frontend
    
    # 设置环境变量
    export REACT_APP_API_URL=http://localhost:8080/api
    export REACT_APP_ENVIRONMENT=development
    
    # 启动开发服务器
    npm start
}

# 主函数
main() {
    echo "🚀 启动前端开发服务器"
    echo ""
    
    check_nodejs
    install_dependencies
    start_frontend
}

# 运行主函数
main "$@"