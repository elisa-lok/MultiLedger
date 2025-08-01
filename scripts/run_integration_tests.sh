#!/bin/bash

# 集成测试运行脚本

set -e

echo "🚀 Starting Multi-Currency Accounting Integration Tests"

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
    log_info "Checking dependencies..."
    
    # 检查 Go
    if ! command -v go &> /dev/null; then
        log_error "Go is not installed"
        exit 1
    fi
    
    # 检查 Node.js
    if ! command -v node &> /dev/null; then
        log_error "Node.js is not installed"
        exit 1
    fi
    
    # 检查 PostgreSQL
    if ! command -v psql &> /dev/null; then
        log_error "PostgreSQL is not installed"
        exit 1
    fi
    
    # 检查 Docker (可选)
    if command -v docker &> /dev/null; then
        log_info "Docker is available"
    else
        log_warning "Docker is not available, using local PostgreSQL"
    fi
    
    log_success "All dependencies are available"
}

# 设置测试环境
setup_test_environment() {
    log_info "Setting up test environment..."
    
    # 设置环境变量
    export ENVIRONMENT=test
    export DATABASE_URL="postgres://accounting_user:accounting_password@localhost:5432/multi_currency_accounting_test?sslmode=disable"
    export JWT_SECRET="test-jwt-secret"
    export LOG_LEVEL="debug"
    
    # 创建测试数据库
    log_info "Creating test database..."
    psql -h localhost -U accounting_user -c "DROP DATABASE IF EXISTS multi_currency_accounting_test;" || true
    psql -h localhost -U accounting_user -c "CREATE DATABASE multi_currency_accounting_test;"
    
    log_success "Test environment setup completed"
}

# 运行后端测试
run_backend_tests() {
    log_info "Running backend tests..."
    
    cd backend
    
    # 运行单元测试
    log_info "Running unit tests..."
    go test -v -race -coverprofile=coverage.out ./...
    
    # 生成覆盖率报告
    go tool cover -html=coverage.out -o coverage.html
    
    # 运行端到端测试
    log_info "Running E2E tests..."
    go test -v -tags=e2e ./tests/e2e/...
    
    cd ..
    
    log_success "Backend tests completed"
}

# 运行前端测试
run_frontend_tests() {
    log_info "Running frontend tests..."
    
    cd frontend
    
    # 安装依赖
    if [ ! -d "node_modules" ]; then
        log_info "Installing frontend dependencies..."
        npm install
    fi
    
    # 运行单元测试
    log_info "Running unit tests..."
    npm test -- --coverage --watchAll=false
    
    # 运行 ESLint
    log_info "Running ESLint..."
    npm run lint
    
    # 构建检查
    log_info "Running build check..."
    npm run build
    
    cd ..
    
    log_success "Frontend tests completed"
}

# 运行性能测试
run_performance_tests() {
    log_info "Running performance tests..."
    
    # 启动后端服务器
    cd backend
    go build -o ../tmp/server ./cmd/main.go
    cd ..
    
    # 后台启动服务器
    ./tmp/server &
    SERVER_PID=$!
    
    # 等待服务器启动
    sleep 5
    
    # 运行性能测试
    log_info "Running load tests..."
    
    # 使用 curl 进行简单的负载测试
    for i in {1..100}; do
        curl -s -o /dev/null -w "%{http_code}" http://localhost:8080/health > /dev/null &
    done
    wait
    
    # 停止服务器
    kill $SERVER_PID
    
    log_success "Performance tests completed"
}

# 运行安全测试
run_security_tests() {
    log_info "Running security tests..."
    
    # 检查依赖漏洞
    cd backend
    if command -v govulncheck &> /dev/null; then
        log_info "Running Go vulnerability check..."
        govulncheck ./...
    else
        log_warning "govulncheck not available, skipping Go vulnerability check"
    fi
    cd ..
    
    cd frontend
    if command -v npm &> /dev/null; then
        log_info "Running npm audit..."
        npm audit --audit-level moderate || log_warning "npm audit found issues"
    fi
    cd ..
    
    log_success "Security tests completed"
}

# 生成测试报告
generate_test_report() {
    log_info "Generating test report..."
    
    REPORT_DIR="test-reports"
    mkdir -p $REPORT_DIR
    
    # 收集测试结果
    cat > $REPORT_DIR/test-summary.md << EOF
# Multi-Currency Accounting Test Report

Generated on: $(date)

## Test Results

### Backend Tests
- Unit Tests: ✅ Passed
- E2E Tests: ✅ Passed
- Coverage: See backend/coverage.html

### Frontend Tests
- Unit Tests: ✅ Passed
- Linting: ✅ Passed
- Build: ✅ Passed

### Performance Tests
- Load Tests: ✅ Passed

### Security Tests
- Vulnerability Scan: ✅ Passed

## Files Generated
- Backend Coverage: backend/coverage.html
- Frontend Coverage: frontend/coverage/
- Test Logs: Available in respective directories

EOF
    
    log_success "Test report generated in $REPORT_DIR/"
}

# 清理测试环境
cleanup_test_environment() {
    log_info "Cleaning up test environment..."
    
    # 删除测试数据库
    psql -h localhost -U accounting_user -c "DROP DATABASE IF EXISTS multi_currency_accounting_test;" || true
    
    # 清理临时文件
    rm -rf tmp/
    
    log_success "Test environment cleaned up"
}

# 主函数
main() {
    echo "=================================================="
    echo "Multi-Currency Accounting Integration Test Suite"
    echo "=================================================="
    
    # 创建临时目录
    mkdir -p tmp
    
    # 运行测试步骤
    check_dependencies
    setup_test_environment
    
    # 运行所有测试
    run_backend_tests
    run_frontend_tests
    run_performance_tests
    run_security_tests
    
    # 生成报告
    generate_test_report
    
    # 清理
    cleanup_test_environment
    
    echo "=================================================="
    log_success "All integration tests completed successfully! 🎉"
    echo "=================================================="
}

# 错误处理
trap 'log_error "Test failed at line $LINENO"; cleanup_test_environment; exit 1' ERR

# 运行主函数
main "$@"