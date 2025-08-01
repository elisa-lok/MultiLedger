-- Docker初始化脚本
-- 数据库和用户已通过环境变量创建

-- 启用UUID扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 创建一些有用的函数
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 显示初始化完成信息
DO $$
BEGIN
    RAISE NOTICE 'Multi-Currency Accounting Database initialized successfully!';
    RAISE NOTICE 'Database: multi_currency_accounting';
    RAISE NOTICE 'User: accounting_user';
END $$;