import React, { useState, useEffect } from 'react';
import { Button, Input, Select } from '../common';
import { TRANSACTION_TYPES, TRANSACTION_TYPE_NAMES } from '../../services/transactionService';
import { getCategories } from '../../services/categoryService';
import { getMembers } from '../../services/memberService';

const TransactionFilter = ({ 
  onFilter, 
  accounts = [], 
  initialFilters = {} 
}) => {
  const [filters, setFilters] = useState({
    type: '',
    category: '',
    account_id: '',
    member_id: '',
    start_date: '',
    end_date: '',
    min_amount: '',
    max_amount: '',
    description: '',
    ...initialFilters
  });

  const [categories, setCategories] = useState([]);
  const [members, setMembers] = useState([]);
  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    loadCategories();
    loadMembers();
  }, []);

  const loadCategories = async () => {
    try {
      const response = await getCategories();
      setCategories(response.data || []);
    } catch (error) {
      console.error('加载分类失败:', error);
    }
  };

  const loadMembers = async () => {
    try {
      const response = await getMembers(true);
      setMembers(response.data || []);
    } catch (error) {
      console.error('加载成员失败:', error);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // 过滤掉空值
    const activeFilters = Object.entries(filters).reduce((acc, [key, value]) => {
      if (value !== '' && value !== null && value !== undefined) {
        acc[key] = value;
      }
      return acc;
    }, {});

    onFilter(activeFilters);
  };

  const handleReset = () => {
    const resetFilters = {
      type: '',
      category: '',
      account_id: '',
      member_id: '',
      start_date: '',
      end_date: '',
      min_amount: '',
      max_amount: '',
      description: '',
    };
    setFilters(resetFilters);
    onFilter({});
  };

  const typeOptions = [
    { value: '', label: '全部类型' },
    ...Object.entries(TRANSACTION_TYPE_NAMES).map(([value, label]) => ({
      value,
      label,
    }))
  ];

  const categoryOptions = [
    { value: '', label: '全部分类' },
    ...categories.map(category => ({
      value: category.name,
      label: category.icon ? `${category.icon} ${category.name}` : category.name,
    }))
  ];

  const accountOptions = [
    { value: '', label: '全部账户' },
    ...accounts.map(account => ({
      value: account.id,
      label: `${account.name} (${account.currency})`,
    }))
  ];

  const memberOptions = [
    { value: '', label: '全部成员' },
    ...members.map(member => ({
      value: member.id,
      label: member.name,
    }))
  ];

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-medium text-gray-900">筛选条件</h3>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setShowAdvanced(!showAdvanced)}
        >
          {showAdvanced ? '收起' : '高级筛选'}
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* 基础筛选 */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Select
            label="交易类型"
            name="type"
            value={filters.type}
            onChange={handleChange}
            options={typeOptions}
          />

          <Select
            label="分类"
            name="category"
            value={filters.category}
            onChange={handleChange}
            options={categoryOptions}
          />

          <Select
            label="账户"
            name="account_id"
            value={filters.account_id}
            onChange={handleChange}
            options={accountOptions}
          />

          <Select
            label="成员"
            name="member_id"
            value={filters.member_id}
            onChange={handleChange}
            options={memberOptions}
          />
        </div>

        {/* 高级筛选 */}
        {showAdvanced && (
          <div className="space-y-4 pt-4 border-t border-gray-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="开始日期"
                type="date"
                name="start_date"
                value={filters.start_date}
                onChange={handleChange}
              />

              <Input
                label="结束日期"
                type="date"
                name="end_date"
                value={filters.end_date}
                onChange={handleChange}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="最小金额"
                type="number"
                name="min_amount"
                value={filters.min_amount}
                onChange={handleChange}
                placeholder="0.00"
                step="0.01"
                min="0"
              />

              <Input
                label="最大金额"
                type="number"
                name="max_amount"
                value={filters.max_amount}
                onChange={handleChange}
                placeholder="0.00"
                step="0.01"
                min="0"
              />
            </div>

            <Input
              label="备注关键词"
              name="description"
              value={filters.description}
              onChange={handleChange}
              placeholder="搜索备注内容"
            />
          </div>
        )}

        {/* 操作按钮 */}
        <div className="flex justify-end space-x-3 pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={handleReset}
          >
            重置
          </Button>
          <Button
            type="submit"
          >
            筛选
          </Button>
        </div>
      </form>
    </div>
  );
};

export default TransactionFilter;