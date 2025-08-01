#!/bin/bash

# 数据库初始化脚本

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

# 配置变量
DB_HOST=${DB_HOST:-localhost}
DB_PORT=${DB_PORT:-5432}
DB_USER=${DB_USER:-accounting_user}
DB_PASSWORD=${DB_PASSWORD:-accounting_password}
DB_NAME=${DB_NAME:-multi_currency_accounting}
DB_TEST_NAME=${DB_TEST_NAME:-multi_currency_accounting_test}

# 检查 PostgreSQL 是否运行
check_postgresql() {
    log_info "检查 PostgreSQL 服务状态..."
    
    if ! command -v psql &> /dev/null; then
        log_error "PostgreSQL 未安装，请先安装 PostgreSQL"
        exit 1
    fi
    
    # 尝试连接到 PostgreSQL
    if ! psql -h $DB_HOST -p $DB_PORT -U postgres -c "SELECT 1;" &> /dev/null; then
        log_error "无法连接到 PostgreSQL，请检查："
        echo "  1. PostgreSQL 服务是否运行"
        echo "  2. 连接参数是否正确"
        echo ""
        echo "启动 PostgreSQL 的命令："
        echo "  macOS: brew services start postgresql"
        echo "  Ubuntu: sudo systemctl start postgresql"
        echo "  Windows: 通过服务管理器启动"
        exit 1
    fi
    
    log_success "PostgreSQL 服务运行正常"
}

# 创建数据库用户
create_user() {
    log_info "创建数据库用户..."
    
    # 检查用户是否已存在
    if psql -h $DB_HOST -p $DB_PORT -U postgres -tAc "SELECT 1 FROM pg_roles WHERE rolname='$DB_USER'" | grep -q 1; then
        log_warning "用户 $DB_USER 已存在"
    else
        psql -h $DB_HOST -p $DB_PORT -U postgres -c "CREATE USER $DB_USER WITH PASSWORD '$DB_PASSWORD';"
        log_success "用户 $DB_USER 创建成功"
    fi
    
    # 授予必要权限
    psql -h $DB_HOST -p $DB_PORT -U postgres -c "ALTER USER $DB_USER CREATEDB;"
    log_success "用户权限设置完成"
}

# 创建数据库
create_database() {
    log_info "创建数据库..."
    
    # 创建主数据库
    if psql -h $DB_HOST -p $DB_PORT -U postgres -lqt | cut -d \| -f 1 | grep -qw $DB_NAME; then
        log_warning "数据库 $DB_NAME 已存在"
    else
        psql -h $DB_HOST -p $DB_PORT -U postgres -c "CREATE DATABASE $DB_NAME OWNER $DB_USER;"
        log_success "数据库 $DB_NAME 创建成功"
    fi
    
    # 创建测试数据库
    if psql -h $DB_HOST -p $DB_PORT -U postgres -lqt | cut -d \| -f 1 | grep -qw $DB_TEST_NAME; then
        log_warning "测试数据库 $DB_TEST_NAME 已存在"
    else
        psql -h $DB_HOST -p $DB_PORT -U postgres -c "CREATE DATABASE $DB_TEST_NAME OWNER $DB_USER;"
        log_success "测试数据库 $DB_TEST_NAME 创建成功"
    fi
    
    # 授予数据库权限
    psql -h $DB_HOST -p $DB_PORT -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE $DB_NAME TO $DB_USER;"
    psql -h $DB_HOST -p $DB_PORT -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE $DB_TEST_NAME TO $DB_USER;"
    log_success "数据库权限设置完成"
}

# 测试数据库连接
test_connection() {
    log_info "测试数据库连接..."
    
    # 测试主数据库连接
    if PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "SELECT 1;" &> /dev/null; then
        log_success "主数据库连接测试成功"
    else
        log_error "主数据库连接测试失败"
        exit 1
    fi
    
    # 测试测试数据库连接
    if PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_TEST_NAME -c "SELECT 1;" &> /dev/null; then
        log_success "测试数据库连接测试成功"
    else
        log_error "测试数据库连接测试失败"
        exit 1
    fi
}

# 创建扩展
create_extensions() {
    log_info "创建数据库扩展..."
    
    # 为主数据库创建扩展
    PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "CREATE EXTENSION IF NOT EXISTS \"uuid-ossp\";" || log_warning "uuid-ossp 扩展创建失败"
    PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "CREATE EXTENSION IF NOT EXISTS \"pg_trgm\";" || log_warning "pg_trgm 扩展创建失败"
    
    # 为测试数据库创建扩展
    PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_TEST_NAME -c "CREATE EXTENSION IF NOT EXISTS \"uuid-ossp\";" || log_warning "uuid-ossp 扩展创建失败"
    PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_TEST_NAME -c "CREATE EXTENSION IF NOT EXISTS \"pg_trgm\";" || log_warning "pg_trgm 扩展创建失败"
    
    log_success "数据库扩展创建完成"
}

# 显示连接信息
show_connection_info() {
    echo ""
    echo "=================================================="
    echo "📊 数据库设置完成"
    echo "=================================================="
    echo ""
    echo "🔧 连接信息:"
    echo "  主机: $DB_HOST"
    echo "  端口: $DB_PORT"
    echo "  用户: $DB_USER"
    echo "  密码: $DB_PASSWORD"
    echo "  主数据库: $DB_NAME"
    echo "  测试数据库: $DB_TEST_NAME"
    echo ""
    echo "🔗 连接字符串:"
    echo "  主数据库: postgres://$DB_USER:$DB_PASSWORD@$DB_HOST:$DB_PORT/$DB_NAME?sslmode=disable"
    echo "  测试数据库: postgres://$DB_USER:$DB_PASSWORD@$DB_HOST:$DB_PORT/$DB_TEST_NAME?sslmode=disable"
    echo ""
    echo "📝 手动连接命令:"
    echo "  PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME"
    echo ""
    echo "🚀 下一步: 运行 ./scripts/start-dev.sh 启动应用"
    echo "=================================================="
}

# 重置数据库（可选）
reset_database() {
    log_warning "重置数据库将删除所有数据！"
    read -p "确定要继续吗？(y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        log_info "重置数据库..."
        
        # 删除数据库
        psql -h $DB_HOST -p $DB_PORT -U postgres -c "DROP DATABASE IF EXISTS $DB_NAME;"
        psql -h $DB_HOST -p $DB_PORT -U postgres -c "DROP DATABASE IF EXISTS $DB_TEST_NAME;"
        
        # 重新创建数据库
        create_database
        create_extensions
        
        log_success "数据库重置完成"
    else
        log_info "取消重置操作"
    fi
}

# 主函数
main() {
    echo "🗄️  设置 Multi-Currency Accounting 数据库"
    echo ""
    
    # 检查参数
    if [ "$1" = "--reset" ]; then
        reset_database
        return
    fi
    
    # 执行设置步骤
    check_postgresql
    create_user
    create_database
    create_extensions
    test_connection
    show_connection_info
    
    log_success "数据库设置完成！"
}

# 显示帮助信息
show_help() {
    echo "数据库设置脚本"
    echo ""
    echo "用法:"
    echo "  $0                设置数据库"
    echo "  $0 --reset        重置数据库（删除所有数据）"
    echo "  $0 --help         显示帮助信息"
    echo ""
    echo "环境变量:"
    echo "  DB_HOST           数据库主机 (默认: localhost)"
    echo "  DB_PORT           数据库端口 (默认: 5432)"
    echo "  DB_USER           数据库用户 (默认: accounting_user)"
    echo "  DB_PASSWORD       数据库密码 (默认: accounting_password)"
    echo "  DB_NAME           主数据库名 (默认: multi_currency_accounting)"
    echo "  DB_TEST_NAME      测试数据库名 (默认: multi_currency_accounting_test)"
}

# 处理命令行参数
case "$1" in
    --help|-h)
        show_help
        ;;
    *)
        main "$@"
        ;;
esac