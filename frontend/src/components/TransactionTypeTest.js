import React from "react";
import { useTranslation } from "react-i18next";
import {
  TRANSACTION_TYPES,
  TRANSACTION_TYPE_NAMES,
} from "../services/transactionService";

const TransactionTypeTest = () => {
  const { t, i18n } = useTranslation();

  const testTranslations = () => {
    console.log("=== i18n Debug Info ===");
    console.log("Current language:", i18n.language);
    console.log("Available languages:", i18n.languages);
    console.log("Loaded resources:", i18n.store.data);

    console.log("=== Service Constants ===");
    console.log("TRANSACTION_TYPE_NAMES:", TRANSACTION_TYPE_NAMES);
    console.log("TRANSACTION_TYPES:", TRANSACTION_TYPES);

    console.log("=== Direct Translation Tests ===");
    console.log("refund key test:", t("transactions.types.refund", "Refund"));
    console.log("income key test:", t("transactions.types.income", "Income"));
    console.log(
      "expense key test:",
      t("transactions.types.expense", "Expense")
    );
    console.log(
      "transfer key test:",
      t("transactions.types.transfer", "Transfer")
    );

    console.log("=== Translation Key Existence Check ===");
    const zhResources = i18n.store.data.zh?.translation;
    console.log("zh translation resource:", zhResources);
    console.log("zh transactions:", zhResources?.transactions);
    console.log("zh transactions.types:", zhResources?.transactions?.types);
    console.log(
      "zh transactions.types.refund:",
      zhResources?.transactions?.types?.refund
    );

    console.log("=== Mapping Logic Test ===");
    Object.entries(TRANSACTION_TYPE_NAMES).forEach(([value, label]) => {
      const translatedLabel = t(`transactions.types.${value}`, label);
      console.log(`${value}: ${label} -> ${translatedLabel}`);
    });

    console.log("=== TransactionFilter Logic Test ===");
    const typeOptions = [
      { value: "", label: t("transactions.filters.allTypes", "所有类型") },
      ...Object.entries(TRANSACTION_TYPE_NAMES).map(([value, label]) => ({
        value,
        label: t(`transactions.types.${value}`, label),
      })),
    ];
    console.log("typeOptions:", typeOptions);
  };

  const forceLanguageChange = () => {
    console.log("Forcing language change to zh");
    i18n.changeLanguage("zh");
  };

  const clearCache = () => {
    console.log("Clearing localStorage cache");
    localStorage.removeItem("i18nextLng");
    window.location.reload();
  };

  return (
    <div className="p-4 bg-gray-100 rounded">
      <h3>Transaction Type Translation Test</h3>
      <p>
        Current Language: <strong>{i18n.language}</strong>
      </p>
      <p>
        Available Languages: <strong>{i18n.languages?.join(", ")}</strong>
      </p>

      <div className="flex gap-2 mb-4">
        <button
          onClick={testTranslations}
          className="bg-blue-500 text-white px-4 py-2 rounded"
        >
          Test Translations (Check Console)
        </button>
        <button
          onClick={forceLanguageChange}
          className="bg-green-500 text-white px-4 py-2 rounded"
        >
          Force Chinese
        </button>
        <button
          onClick={clearCache}
          className="bg-red-500 text-white px-4 py-2 rounded"
        >
          Clear Cache & Reload
        </button>
      </div>

      <div className="mt-4">
        <h4>Direct Translation Test:</h4>
        <ul>
          <li>income: {t("transactions.types.income", "Income")}</li>
          <li>expense: {t("transactions.types.expense", "Expense")}</li>
          <li>transfer: {t("transactions.types.transfer", "Transfer")}</li>
          <li>refund: {t("transactions.types.refund", "Refund")}</li>
        </ul>
      </div>

      <div className="mt-4">
        <h4>Service Constants Mapping:</h4>
        <ul>
          {Object.entries(TRANSACTION_TYPE_NAMES).map(([value, label]) => (
            <li key={value}>
              {value}: {label} -&gt; {t(`transactions.types.${value}`, label)}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4">
        <h4>Simulated TransactionFilter Options:</h4>
        <ul>
          <li>{t("transactions.filters.allTypes", "所有类型")}</li>
          {Object.entries(TRANSACTION_TYPE_NAMES).map(([value, label]) => (
            <li key={value}>{t(`transactions.types.${value}`, label)}</li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default TransactionTypeTest;
