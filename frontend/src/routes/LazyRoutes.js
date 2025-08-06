import { lazyRoute } from "../utils/lazyLoad";

// Lazy loaded page components
export const Dashboard = lazyRoute(
  () => import("../pages/Dashboard"),
  "Dashboard"
);

export const Accounts = lazyRoute(
  () => import("../pages/Accounts"),
  "Accounts"
);

export const Transactions = lazyRoute(
  () => import("../pages/Transactions"),
  "Transactions"
);

export const Statistics = lazyRoute(
  () => import("../pages/Statistics"),
  "Statistics"
);

export const Settings = lazyRoute(
  () => import("../pages/Settings"),
  "Settings"
);

export const Login = lazyRoute(() => import("../pages/Login"), "Login");

export const Register = lazyRoute(
  () => import("../pages/Register"),
  "Register"
);

// Lazy loaded components
export const AccountForm = lazyRoute(
  () => import("../components/AccountForm"),
  "AccountForm"
);

export const TransactionForm = lazyRoute(
  () => import("../components/TransactionForm"),
  "TransactionForm"
);

export const ExchangeRateDisplay = lazyRoute(
  () => import("../components/ExchangeRateDisplay"),
  "ExchangeRateDisplay"
);

export const StatisticsCharts = lazyRoute(
  () => import("../components/StatisticsCharts"),
  "StatisticsCharts"
);

// Route preload configuration
export const routePreloadConfig = {
  // High priority routes (needed immediately after user login)
  high: [Dashboard, Accounts],

  // Medium priority routes (user might access soon)
  medium: [Transactions, Statistics],

  // Low priority routes (user occasionally accesses)
  low: [Settings],
};

// Component preload configuration
export const componentPreloadConfig = {
  // Form components (needed during user interaction)
  forms: [AccountForm, TransactionForm],

  // Display components (might be needed during page load)
  displays: [ExchangeRateDisplay, StatisticsCharts],
};

export default {
  Dashboard,
  Accounts,
  Transactions,
  Statistics,
  Settings,
  Login,
  Register,
  AccountForm,
  TransactionForm,
  ExchangeRateDisplay,
  StatisticsCharts,
  routePreloadConfig,
  componentPreloadConfig,
};
