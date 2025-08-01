#!/bin/bash

# 数据库设置脚本

set -e

DB_NAME="multi_currency_accounting"
DB_USER="accounting_user"
DB_PASSWORD="accounting_password"
DB_HOST="localhost"
DB_PORT="5432"

echo "设置多货币记账本数据库..."

# 检查PostgreSQL是否运行
if ! pg_isready -h $DB_HOST -p $DB_PORT > /dev/null 2>&1; then
    echo "错误: PostgreSQL未运行在 $DB_HOST:$DB_PORT"
    echo "请先启动PostgreSQL服务"
    exit 1
fi

echo "✓ PostgreSQL服务正在运行"

# 检查数据库是否存在
if psql -h $DB_HOST -p $DB_PORT -U postgres -lqt | cut -d \| -f 1 | grep -qw $DB_NAME; then
    echo "数据库 '$DB_NAME' 已存在"
    read -p "是否要删除并重新创建? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo "删除现有数据库..."
        psql -h $DB_HOST -p $DB_PORT -U postgres -c "DROP DATABASE IF EXISTS $DB_NAME;"
        psql -h $DB_HOST -p $DB_PORT -U postgres -c "DROP USER IF EXISTS $DB_USER;"
    else
        echo "保持现有数据库"
        exit 0
    fi
fi

# 创建用户
echo "创建数据库用户..."
psql -h $DB_HOST -p $DB_PORT -U postgres -c "CREATE USER $DB_USER WITH PASSWORD '$DB_PASSWORD';"

# 创建数据库
echo "创建数据库..."
psql -h $DB_HOST -p $DB_PORT -U postgres -c "CREATE DATABASE $DB_NAME OWNER $DB_USER;"

# 授予权限
echo "授予权限..."
psql -h $DB_HOST -p $DB_PORT -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE $DB_NAME TO $DB_USER;"

# 连接到新数据库并启用扩展
echo "启用UUID扩展..."
psql -h $DB_HOST -p $DB_PORT -U postgres -d $DB_NAME -c "CREATE EXTENSION IF NOT EXISTS \"uuid-ossp\";"

echo "✓ 数据库设置完成!"
echo ""
echo "数据库连接信息:"
echo "  主机: $DB_HOST"
echo "  端口: $DB_PORT"
echo "  数据库: $DB_NAME"
echo "  用户: $DB_USER"
echo "  密码: $DB_PASSWORD"
echo ""
echo "连接字符串:"
echo "  postgres://$DB_USER:$DB_PASSWORD@$DB_HOST:$DB_PORT/$DB_NAME?sslmode=disable"
echo ""
echo "请将此连接字符串添加到 backend/.env 文件中的 DATABASE_URL 变量"