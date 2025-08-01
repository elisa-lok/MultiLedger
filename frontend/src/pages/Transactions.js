import React, { useState, useEffect } from 'react';
import { Button } from '../components/common';
import TransactionForm from '../components/transactions/TransactionForm';
import TransactionList from '../components/transactions/TransactionList';
import TransactionFilter from '../components/transactions/TransactionFilter';
import { searchTransactions } from '../services/transactionService';
import { useToast } from '../components/Toast';

// API 基础 URL
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080/api';

const Transactions = () => {
  const { showError } = useToast();
  const [transactions, setTransactions] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [accountsLoading, setAccountsLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [currentFilters, setCurrentFilters] = useState({});
  const [pagination, setPagination] = useState({
    page: 1,
    page_size: 20,
    total: 0,
    total_pages: 0,
  });

  useEffect(() => {
    loadTransactions();
    loadAccounts();
  }, [currentFilters, pagination.page]);

  const loadTransactions = async () => {
    setLoading(true);
    try {
      const response = await searchTransactions({
        ...currentFilters,
        page: pagination.page,
        page_size: pagination.page_size,
      });
      setTransactions(response.data || []);
      setPagination(response.pagination || pagination);
    } catch (error) {
      console.error('加载交易失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadAccounts = async () => {
    setAccountsLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/accounts`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error('获取账户列表失败');
      }
      
      const data = await response.json();
      // 只显示活跃的账户用于交易
      setAccounts((data.data || []).filter(account => account.is_active));
    } catch (error) {
      console.error('加载账户失败:', error);
      showError('加载账户失败: ' + error.message);
      setAccounts([]);
    } finally {
      setAccountsLoading(false);
    }
  };

  const handleFilter = (filters) => {
    setCurrentFilters(filters);
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleEdit = (transaction) => {
    setEditingTransaction(transaction);
    setShowForm(true);
  };

  const handleFormSuccess = () => {
    loadTransactions();
    setShowForm(false);
    setEditingTransaction(null);
  };

  const handleFormClose = () => {
    setShowForm(false);
    setEditingTransaction(null);
  };



  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">交易记录</h1>
        <Button
          onClick={() => setShowForm(true)}
        >
          ➕ 添加交易
        </Button>
      </div>

      {/* 筛选组件 */}
      <TransactionFilter
        onFilter={handleFilter}
        accounts={accounts}
        initialFilters={currentFilters}
      />

      {/* 交易列表 */}
      <TransactionList
        transactions={transactions}
        loading={loading}
        onEdit={handleEdit}
        onRefresh={loadTransactions}
      />

      {/* 分页 */}
      {pagination.total_pages > 1 && (
        <div className="flex justify-center">
          <div className="flex space-x-2">
            <Button
              variant="outline"
              disabled={pagination.page <= 1}
              onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
            >
              上一页
            </Button>
            <span className="flex items-center px-4 py-2 text-sm text-gray-700">
              第 {pagination.page} 页，共 {pagination.total_pages} 页
            </span>
            <Button
              variant="outline"
              disabled={pagination.page >= pagination.total_pages}
              onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
            >
              下一页
            </Button>
          </div>
        </div>
      )}

      {/* 交易表单 */}
      <TransactionForm
        isOpen={showForm}
        onClose={handleFormClose}
        transaction={editingTransaction}
        accounts={accounts}
        accountsLoading={accountsLoading}
        onSuccess={handleFormSuccess}
      />
    </div>
  );
};

export default Transactions;