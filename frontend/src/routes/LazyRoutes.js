import { lazyRoute } from "../utils/lazyLoad";

// 懒加载页面组件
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

// 懒加载组件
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

// 路由预加载配置
export const routePreloadConfig = {
  // 高优先级路由（用户登录后立即需要的）
  high: [Dashboard, Accounts],

  // 中优先级路由（用户可能很快访问的）
  medium: [Transactions, Statistics],

  // 低优先级路由（用户偶尔访问的）
  low: [Settings],
};

// 组件预加载配置
export const componentPreloadConfig = {
  // 表单组件（用户交互时需要的）
  forms: [AccountForm, TransactionForm],

  // 显示组件（页面加载时可能需要的）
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
