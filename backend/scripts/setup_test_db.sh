#!/bin/bash

# 设置测试数据库脚本

# 默认配置
DB_HOST=${TEST_DB_HOST:-localhost}
DB_PORT=${TEST_DB_PORT:-5432}
DB_USER=${TEST_DB_USER:-postgres}
DB_PASSWORD=${TEST_DB_PASSWORD:-password}
DB_NAME=${TEST_DB_NAME:-multi_currency_test}

echo "设置测试数据库..."
echo "Host: $DB_HOST"
echo "Port: $DB_PORT"
echo "User: $DB_USER"
echo "Database: $DB_NAME"

# 检查PostgreSQL是否运行
if ! pg_isready -h $DB_HOST -p $DB_PORT -U $DB_USER; then
    echo "错误: PostgreSQL服务器未运行或无法连接"
    echo "请确保PostgreSQL正在运行，或者使用以下命令启动:"
    echo "  brew services start postgresql  # macOS with Homebrew"
    echo "  sudo systemctl start postgresql # Linux with systemd"
    echo "  docker run --name postgres-test -e POSTGRES_PASSWORD=$DB_PASSWORD -p $DB_PORT:5432 -d postgres  # Docker"
    exit 1
fi

# 创建测试数据库（如果不存在）
PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -tc "SELECT 1 FROM pg_database WHERE datname = '$DB_NAME'" | grep -q 1 || \
PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -c "CREATE DATABASE $DB_NAME"

echo "测试数据库设置完成！"
echo ""
echo "运行测试命令:"
echo "  go test ./internal/services -v"
echo ""
echo "或者设置环境变量后运行:"
echo "  export TEST_DB_HOST=$DB_HOST"
echo "  export TEST_DB_PORT=$DB_PORT"
echo "  export TEST_DB_USER=$DB_USER"
echo "  export TEST_DB_PASSWORD=$DB_PASSWORD"
echo "  export TEST_DB_NAME=$DB_NAME"
echo "  go test ./internal/services -v"