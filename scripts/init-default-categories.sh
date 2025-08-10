#!/bin/bash

# 初始化默认分类脚本

echo "🚀 Initializing default categories..."

# 进入后端目录
cd backend

# 运行初始化脚本
go run scripts/init-default-categories.go

echo "✅ Default categories initialization completed!"