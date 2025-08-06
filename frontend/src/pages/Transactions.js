import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../components/common";
import TransactionForm from "../components/transactions/TransactionForm";
import TransactionList from "../components/transactions/TransactionList";
import TransactionFilter from "../components/transactions/TransactionFilter";
import { searchTransactions } from "../services/transactionService";
import { useToast } from "../components/Toast";

// API base URL
const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://localhost:8080/api";

const Transactions = () => {
  const { t } = useTranslation();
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
      console.error("Failed to load transactions:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadAccounts = async () => {
    setAccountsLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE_URL}/accounts`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch account list");
      }

      const data = await response.json();
      // Only show active accounts for transactions
      setAccounts((data.data || []).filter((account) => account.is_active));
    } catch (error) {
      console.error("Failed to load accounts:", error);
      showError(
        t("messages.error.loadFailed", "数据加载失败") + ": " + error.message
      );
      setAccounts([]);
    } finally {
      setAccountsLoading(false);
    }
  };

  const handleFilter = (filters) => {
    setCurrentFilters(filters);
    setPagination((prev) => ({ ...prev, page: 1 }));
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
        <h1 className="text-2xl font-bold text-gray-900">
          {t("transactions.title", "交易管理")}
        </h1>
        <Button onClick={() => setShowForm(true)}>
          ➕ {t("transactions.addTransaction", "添加交易")}
        </Button>
      </div>

      {/* Filter component */}
      <TransactionFilter
        onFilter={handleFilter}
        accounts={accounts}
        initialFilters={currentFilters}
      />

      {/* Transaction list */}
      <TransactionList
        transactions={transactions}
        loading={loading}
        onEdit={handleEdit}
        onRefresh={loadTransactions}
      />

      {/* Pagination */}
      {pagination.total_pages > 1 && (
        <div className="flex justify-center">
          <div className="flex space-x-2">
            <Button
              variant="outline"
              disabled={pagination.page <= 1}
              onClick={() =>
                setPagination((prev) => ({ ...prev, page: prev.page - 1 }))
              }
            >
              {t("common.previous", "上一步")}
            </Button>
            <span className="flex items-center px-4 py-2 text-sm text-gray-700">
              {t("common.pageInfo", "第 {{current}} 页，共 {{total}} 页", {
                current: pagination.page,
                total: pagination.total_pages,
              })}
            </span>
            <Button
              variant="outline"
              disabled={pagination.page >= pagination.total_pages}
              onClick={() =>
                setPagination((prev) => ({ ...prev, page: prev.page + 1 }))
              }
            >
              {t("common.next", "下一步")}
            </Button>
          </div>
        </div>
      )}

      {/* Transaction form */}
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
