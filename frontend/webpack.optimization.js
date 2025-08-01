// Webpack 优化配置

const path = require("path");
const { BundleAnalyzerPlugin } = require("webpack-bundle-analyzer");
const CompressionPlugin = require("compression-webpack-plugin");

module.exports = {
  // 代码分割配置
  splitChunks: {
    chunks: "all",
    cacheGroups: {
      // 第三方库单独打包
      vendor: {
        test: /[\\/]node_modules[\\/]/,
        name: "vendors",
        chunks: "all",
        priority: 10,
        reuseExistingChunk: true,
      },

      // React 相关库单独打包
      react: {
        test: /[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom)[\\/]/,
        name: "react",
        chunks: "all",
        priority: 20,
        reuseExistingChunk: true,
      },

      // UI 库单独打包
      ui: {
        test: /[\\/]node_modules[\\/](@headlessui|@heroicons|tailwindcss)[\\/]/,
        name: "ui",
        chunks: "all",
        priority: 15,
        reuseExistingChunk: true,
      },

      // 图表库单独打包
      charts: {
        test: /[\\/]node_modules[\\/](chart\.js|chartjs-|recharts)[\\/]/,
        name: "charts",
        chunks: "all",
        priority: 15,
        reuseExistingChunk: true,
      },

      // 工具库单独打包
      utils: {
        test: /[\\/]node_modules[\\/](lodash|moment|date-fns|axios)[\\/]/,
        name: "utils",
        chunks: "all",
        priority: 15,
        reuseExistingChunk: true,
      },

      // 公共组件
      common: {
        name: "common",
        minChunks: 2,
        chunks: "all",
        priority: 5,
        reuseExistingChunk: true,
        enforce: true,
      },
    },
  },

  // 运行时优化
  runtimeChunk: {
    name: "runtime",
  },

  // 压缩优化
  minimize: true,
  minimizer: [
    // Terser 压缩 JS
    new (require("terser-webpack-plugin"))({
      terserOptions: {
        compress: {
          drop_console: process.env.NODE_ENV === "production",
          drop_debugger: true,
          pure_funcs: ["console.log", "console.info", "console.debug"],
        },
        mangle: {
          safari10: true,
        },
        format: {
          comments: false,
        },
      },
      extractComments: false,
    }),

    // CSS 压缩
    new (require("css-minimizer-webpack-plugin"))({
      minimizerOptions: {
        preset: [
          "default",
          {
            discardComments: { removeAll: true },
          },
        ],
      },
    }),
  ],

  // 模块解析优化
  moduleIds: "deterministic",
  chunkIds: "deterministic",

  // 副作用标记
  sideEffects: false,

  // 插件配置
  plugins: [
    // Gzip 压缩
    new CompressionPlugin({
      algorithm: "gzip",
      test: /\.(js|css|html|svg)$/,
      threshold: 8192,
      minRatio: 0.8,
    }),

    // Brotli 压缩
    new CompressionPlugin({
      filename: "[path][base].br",
      algorithm: "brotliCompress",
      test: /\.(js|css|html|svg)$/,
      compressionOptions: {
        level: 11,
      },
      threshold: 8192,
      minRatio: 0.8,
    }),

    // 包分析器（仅在分析模式下启用）
    ...(process.env.ANALYZE === "true"
      ? [
          new BundleAnalyzerPlugin({
            analyzerMode: "static",
            openAnalyzer: false,
            reportFilename: "bundle-report.html",
          }),
        ]
      : []),
  ],

  // 性能提示
  performance: {
    hints: process.env.NODE_ENV === "production" ? "warning" : false,
    maxEntrypointSize: 512000,
    maxAssetSize: 512000,
  },
};

// 开发环境优化
const developmentOptimizations = {
  // 快速构建
  removeAvailableModules: false,
  removeEmptyChunks: false,
  splitChunks: {
    chunks: "all",
    cacheGroups: {
      vendor: {
        test: /[\\/]node_modules[\\/]/,
        name: "vendors",
        chunks: "all",
      },
    },
  },
};

// 生产环境优化
const productionOptimizations = {
  // 完整优化
  minimize: true,
  sideEffects: false,
  usedExports: true,
  providedExports: true,
  concatenateModules: true,
  flagIncludedChunks: true,
  occurrenceOrder: true,
  mangleWasmImports: true,
  removeAvailableModules: true,
  removeEmptyChunks: true,
  mergeDuplicateChunks: true,
};

module.exports =
  process.env.NODE_ENV === "production"
    ? { ...module.exports, ...productionOptimizations }
    : { ...module.exports, ...developmentOptimizations };
