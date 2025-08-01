#!/bin/bash

# 运行测试脚本

set -e

echo "🚀 启动测试数据库..."
docker-compose -f docker-compose.test.yml up -d

echo "⏳ 等待数据库启动..."
sleep 5

# 等待数据库健康检查通过
echo "🔍 检查数据库连接..."
until docker-compose -f docker-compose.test.yml exec -T postgres-test pg_isready -U postgres; do
  echo "等待PostgreSQL启动..."
  sleep 2
done

echo "✅ 数据库已就绪！"

# 设置测试环境变量
export TEST_DB_HOST=localhost
export TEST_DB_PORT=5433
export TEST_DB_USER=postgres
export TEST_DB_PASSWORD=password
export TEST_DB_NAME=multi_currency_test

echo "🧪 运行测试..."

# 运行认证相关测试
if go test ./internal/services -run "TestAuth" -v; then
    echo "✅ 认证测试通过！"
else
    echo "❌ 认证测试失败！"
    TEST_FAILED=1
fi

# 运行工具类测试
if go test ./internal/utils -v; then
    echo "✅ 工具类测试通过！"
else
    echo "❌ 工具类测试失败！"
    TEST_FAILED=1
fi

echo "🧹 清理测试数据库..."
docker-compose -f docker-compose.test.yml down

if [ "$TEST_FAILED" = "1" ]; then
    echo "❌ 部分测试失败"
    exit 1
else
    echo "🎉 所有测试通过！"
fi