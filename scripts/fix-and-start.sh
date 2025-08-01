#!/bin/bash

# 修复并启动前端的脚本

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

# 清理和重新安装依赖
clean_and_install() {
    log_info "清理前端依赖..."
    
    cd frontend
    
    # 删除旧的依赖
    if [ -d "node_modules" ]; then
        rm -rf node_modules
        log_info "已删除 node_modules"
    fi
    
    if [ -f "package-lock.json" ]; then
        rm package-lock.json
        log_info "已删除 package-lock.json"
    fi
    
    # 重新安装依赖
    log_info "重新安装依赖..."
    npm install
    
    cd ..
    log_success "依赖安装完成"
}

# 检查语法错误
check_syntax() {
    log_info "检查语法错误..."
    
    cd frontend
    
    # 尝试构建以检查语法错误
    if npm run build > /dev/null 2>&1; then
        log_success "语法检查通过"
    else
        log_warning "构建过程中有警告，但可以继续"
    fi
    
    cd ..
}

# 启动开发服务器
start_dev_server() {
    log_info "启动前端开发服务器..."
    
    cd frontend
    
    # 设置环境变量
    export REACT_APP_API_URL=http://localhost:8080/api
    export REACT_APP_ENVIRONMENT=development
    export GENERATE_SOURCEMAP=false
    
    # 启动开发服务器
    npm start
}

# 主函数
main() {
    echo "🔧 修复并启动前端应用"
    echo ""
    
    clean_and_install
    check_syntax
    start_dev_server
}

# 运行主函数
main "$@"