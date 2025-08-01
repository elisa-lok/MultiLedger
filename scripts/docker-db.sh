#!/bin/bash

# Docker数据库管理脚本

set -e

COMPOSE_FILE="docker-compose.yml"

show_help() {
    echo "Docker数据库管理脚本"
    echo ""
    echo "用法: $0 [命令]"
    echo ""
    echo "命令:"
    echo "  start     启动数据库服务"
    echo "  stop      停止数据库服务"
    echo "  restart   重启数据库服务"
    echo "  status    查看服务状态"
    echo "  logs      查看数据库日志"
    echo "  shell     连接到数据库shell"
    echo "  reset     重置数据库（删除所有数据）"
    echo "  backup    备份数据库"
    echo "  help      显示此帮助信息"
    echo ""
    echo "示例:"
    echo "  $0 start    # 启动数据库"
    echo "  $0 logs     # 查看日志"
    echo "  $0 shell    # 连接数据库"
}

check_docker() {
    if ! command -v docker &> /dev/null; then
        echo "错误: Docker未安装"
        echo "请先安装Docker: https://docs.docker.com/get-docker/"
        exit 1
    fi

    if ! command -v docker-compose &> /dev/null; then
        echo "错误: Docker Compose未安装"
        echo "请先安装Docker Compose: https://docs.docker.com/compose/install/"
        exit 1
    fi
}

start_db() {
    echo "启动数据库服务..."
    docker-compose -f $COMPOSE_FILE up -d postgres
    
    echo "等待数据库启动..."
    sleep 5
    
    # 检查数据库健康状态
    for i in {1..30}; do
        if docker-compose -f $COMPOSE_FILE exec postgres pg_isready -U accounting_user -d multi_currency_accounting > /dev/null 2>&1; then
            echo "✓ 数据库启动成功!"
            echo ""
            echo "数据库连接信息:"
            echo "  主机: localhost"
            echo "  端口: 5432"
            echo "  数据库: multi_currency_accounting"
            echo "  用户: accounting_user"
            echo "  密码: accounting_password"
            echo ""
            echo "连接字符串:"
            echo "  postgres://accounting_user:accounting_password@localhost:5432/multi_currency_accounting?sslmode=disable"
            return 0
        fi
        echo "等待数据库启动... ($i/30)"
        sleep 2
    done
    
    echo "错误: 数据库启动超时"
    docker-compose -f $COMPOSE_FILE logs postgres
    exit 1
}

stop_db() {
    echo "停止数据库服务..."
    docker-compose -f $COMPOSE_FILE stop
    echo "✓ 数据库服务已停止"
}

restart_db() {
    echo "重启数据库服务..."
    docker-compose -f $COMPOSE_FILE restart postgres
    echo "✓ 数据库服务已重启"
}

show_status() {
    echo "服务状态:"
    docker-compose -f $COMPOSE_FILE ps
}

show_logs() {
    echo "数据库日志:"
    docker-compose -f $COMPOSE_FILE logs -f postgres
}

connect_shell() {
    echo "连接到数据库shell..."
    docker-compose -f $COMPOSE_FILE exec postgres psql -U accounting_user -d multi_currency_accounting
}

reset_db() {
    echo "警告: 这将删除所有数据库数据!"
    read -p "确定要继续吗? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo "重置数据库..."
        docker-compose -f $COMPOSE_FILE down -v
        docker-compose -f $COMPOSE_FILE up -d postgres
        echo "✓ 数据库已重置"
    else
        echo "操作已取消"
    fi
}

backup_db() {
    BACKUP_FILE="backup_$(date +%Y%m%d_%H%M%S).sql"
    echo "备份数据库到 $BACKUP_FILE..."
    docker-compose -f $COMPOSE_FILE exec -T postgres pg_dump -U accounting_user multi_currency_accounting > $BACKUP_FILE
    echo "✓ 数据库备份完成: $BACKUP_FILE"
}

start_pgadmin() {
    echo "启动PgAdmin..."
    docker-compose -f $COMPOSE_FILE up -d pgadmin
    echo "✓ PgAdmin已启动"
    echo "访问地址: http://localhost:5050"
    echo "用户名: admin@example.com"
    echo "密码: admin123"
}

# 检查Docker
check_docker

# 处理命令
case "${1:-help}" in
    start)
        start_db
        ;;
    stop)
        stop_db
        ;;
    restart)
        restart_db
        ;;
    status)
        show_status
        ;;
    logs)
        show_logs
        ;;
    shell)
        connect_shell
        ;;
    reset)
        reset_db
        ;;
    backup)
        backup_db
        ;;
    pgadmin)
        start_pgadmin
        ;;
    help|--help|-h)
        show_help
        ;;
    *)
        echo "未知命令: $1"
        echo "使用 '$0 help' 查看可用命令"
        exit 1
        ;;
esac