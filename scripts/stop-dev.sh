#!/bin/bash

# 开发环境停止脚本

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

# 停止服务
stop_services() {
    log_info "停止开发服务..."
    
    # 停止后端服务
    if [ -f "tmp/backend.pid" ]; then
        BACKEND_PID=$(cat tmp/backend.pid)
        if kill -0 $BACKEND_PID 2>/dev/null; then
            log_info "停止后端服务 (PID: $BACKEND_PID)"
            kill $BACKEND_PID
            sleep 2
            if kill -0 $BACKEND_PID 2>/dev/null; then
                log_warning "强制停止后端服务"
                kill -9 $BACKEND_PID
            fi
        fi
        rm tmp/backend.pid
        log_success "后端服务已停止"
    else
        log_warning "未找到后端服务 PID 文件"
    fi
    
    # 停止前端服务
    if [ -f "tmp/frontend.pid" ]; then
        FRONTEND_PID=$(cat tmp/frontend.pid)
        if kill -0 $FRONTEND_PID 2>/dev/null; then
            log_info "停止前端服务 (PID: $FRONTEND_PID)"
            kill $FRONTEND_PID
            sleep 2
            if kill -0 $FRONTEND_PID 2>/dev/null; then
                log_warning "强制停止前端服务"
                kill -9 $FRONTEND_PID
            fi
        fi
        rm tmp/frontend.pid
        log_success "前端服务已停止"
    else
        log_warning "未找到前端服务 PID 文件"
    fi
    
    # 额外清理：查找并停止可能的残留进程
    log_info "清理残留进程..."
    
    # 查找并停止 Go 进程
    GO_PIDS=$(pgrep -f "go run cmd/main.go" || true)
    if [ ! -z "$GO_PIDS" ]; then
        log_info "停止残留的 Go 进程: $GO_PIDS"
        echo $GO_PIDS | xargs kill -9 2>/dev/null || true
    fi
    
    # 查找并停止 Node 进程
    NODE_PIDS=$(pgrep -f "react-scripts start" || true)
    if [ ! -z "$NODE_PIDS" ]; then
        log_info "停止残留的 Node 进程: $NODE_PIDS"
        echo $NODE_PIDS | xargs kill -9 2>/dev/null || true
    fi
    
    # 查找并停止占用端口的进程
    PORT_8080_PID=$(lsof -ti:8080 || true)
    if [ ! -z "$PORT_8080_PID" ]; then
        log_info "停止占用端口 8080 的进程: $PORT_8080_PID"
        kill -9 $PORT_8080_PID 2>/dev/null || true
    fi
    
    PORT_3000_PID=$(lsof -ti:3000 || true)
    if [ ! -z "$PORT_3000_PID" ]; then
        log_info "停止占用端口 3000 的进程: $PORT_3000_PID"
        kill -9 $PORT_3000_PID 2>/dev/null || true
    fi
}

# 清理临时文件
cleanup_files() {
    log_info "清理临时文件..."
    
    # 清理 PID 文件
    rm -f tmp/backend.pid tmp/frontend.pid
    
    # 清理日志文件（可选）
    if [ "$1" = "--clean-logs" ]; then
        log_info "清理日志文件..."
        rm -f logs/backend.log logs/frontend.log
    fi
    
    log_success "临时文件清理完成"
}

# 显示状态
show_status() {
    echo ""
    echo "=================================================="
    echo "🛑 Multi-Currency Accounting 开发环境已停止"
    echo "=================================================="
    echo ""
    echo "📝 日志文件保留在 logs/ 目录中"
    echo "🚀 重新启动: ./scripts/start-dev.sh"
    echo "=================================================="
}

# 主函数
main() {
    echo "🛑 停止 Multi-Currency Accounting 开发环境"
    echo ""
    
    stop_services
    cleanup_files "$1"
    show_status
    
    log_success "所有服务已停止"
}

# 运行主函数
main "$@"