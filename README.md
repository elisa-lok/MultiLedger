# MultiLedger

A comprehensive multi-currency accounting system that supports multiple currencies, exchange rate conversion, statistical analysis, and more.

## 🚀 Features

### Backend Features

- ✅ Go + Gin + GORM architecture
- ✅ PostgreSQL database
- ✅ JWT authentication system
- ✅ Multi-currency support and exchange rate conversion
- ✅ Account management and transfer functionality
- ✅ Transaction recording and category management
- ✅ Data statistics and chart analysis
- ✅ Caching system and performance optimization
- ✅ Error handling and logging system
- ✅ Data backup and recovery

### Frontend Features

- ✅ React + Tailwind CSS
- ✅ Responsive design
- ✅ Code splitting and lazy loading
- ✅ Error boundary handling
- ✅ Performance monitoring
- ✅ Real-time data updates
- ✅ Chart statistics display

## 📋 System Requirements

- Go 1.21+
- Node.js 18+
- PostgreSQL 13+
- Git

## 🛠️ Local Development Setup

### 1. Clone the Project

```bash
git clone <repository-url>
cd MultiLedger
```

### 2. Database Setup

#### Install PostgreSQL

```bash
# macOS
brew install postgresql
brew services start postgresql

# Ubuntu/Debian
sudo apt-get install postgresql postgresql-contrib
sudo systemctl start postgresql

# Windows
# Download and install PostgreSQL official installer
```

#### Create Database and User

```bash
# Connect to PostgreSQL
psql postgres

# Create user and database
CREATE USER accounting_user WITH PASSWORD 'accounting_password';
CREATE DATABASE multi_currency_accounting OWNER accounting_user;
GRANT ALL PRIVILEGES ON DATABASE multi_currency_accounting TO accounting_user;

# Exit
\q
```

### 3. Backend Setup

#### Install Dependencies

```bash
cd backend
go mod download
```

#### Environment Configuration

Create `.env` file:

```bash
cp .env.example .env
```

Edit `.env` file:

```env
PORT=8080
DATABASE_URL=postgres://accounting_user:accounting_password@localhost:5432/multi_currency_accounting?sslmode=disable
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
ENVIRONMENT=development

# Logging configuration
LOG_LEVEL=debug
LOG_FORMAT=text
LOG_OUTPUT=both
LOG_FILE_PATH=logs/app.log

# Exchange rate API configuration (optional)
EXCHANGE_RATE_API_KEY=your-api-key
FIXER_API_KEY=your-fixer-api-key
```

#### Run Database Migration

```bash
go run cmd/main.go
```

### 4. Frontend Setup

#### Install Dependencies

```bash
cd frontend
npm install
```

#### Environment Configuration

Create `.env` file:

```bash
cp .env.example .env
```

Edit `.env` file:

```env
REACT_APP_API_URL=http://localhost:8080/api
REACT_APP_ENVIRONMENT=development
```

## 🚀 Start the Project

### Method 1: Using Start Script (Recommended)

```bash
# In project root directory
chmod +x scripts/start-dev.sh
./scripts/start-dev.sh
```

### Method 2: Manual Start

#### Start Backend

```bash
cd backend
go run cmd/main.go
```

#### Start Frontend

```bash
cd frontend
npm start
```

## 📱 Access the Application

- Frontend Application: http://localhost:3000
- Backend API: http://localhost:8080
- API Documentation: http://localhost:8080/swagger (if Swagger is configured)

## 🧪 Running Tests

### Backend Tests

```bash
cd backend
go test -v ./...
```

### Frontend Tests

```bash
cd frontend
npm test
```

### Integration Tests

```bash
chmod +x scripts/run_integration_tests.sh
./scripts/run_integration_tests.sh
```

## 📊 Performance Monitoring

Visit the following endpoints to check system status:

- Health Check: http://localhost:8080/api/system/health
- Performance Metrics: http://localhost:8080/api/monitoring/metrics
- Cache Statistics: http://localhost:8080/api/monitoring/cache/stats

## 🔧 Development Tools

### Recommended VS Code Extensions

- Go (Official)
- ES7+ React/Redux/React-Native snippets
- Tailwind CSS IntelliSense
- Prettier - Code formatter
- ESLint

### Code Formatting

```bash
# Go code formatting
cd backend
go fmt ./...

# Frontend code formatting
cd frontend
npm run format
```

## 📁 Project Structure

```
MultiLedger/
├── backend/                 # Go backend
│   ├── cmd/                # Application entry point
│   ├── internal/           # Internal packages
│   │   ├── config/        # Configuration
│   │   ├── database/      # Database
│   │   ├── handlers/      # HTTP handlers
│   │   ├── middleware/    # Middleware
│   │   ├── models/        # Data models
│   │   ├── services/      # Business logic
│   │   ├── utils/         # Utility functions
│   │   ├── cache/         # Cache system
│   │   └── monitoring/    # Monitoring system
│   ├── migrations/        # Database migrations
│   └── tests/            # Test files
├── frontend/               # React frontend
│   ├── public/           # Static files
│   ├── src/              # Source code
│   │   ├── components/   # React components
│   │   ├── pages/        # Page components
│   │   ├── utils/        # Utility functions
│   │   ├── hooks/        # Custom hooks
│   │   └── styles/       # Style files
│   └── tests/            # Test files
└── scripts/               # Script files
```

## 🐛 Troubleshooting

### Common Issues

1. **Database Connection Failed**

   - Check if PostgreSQL is running
   - Verify database connection string
   - Confirm user permissions

2. **Port Already in Use**

   ```bash
   # Find process using the port
   lsof -i :8080
   lsof -i :3000

   # Kill the process
   kill -9 <PID>
   ```

3. **Dependency Installation Failed**

   ```bash
   # Clean Go module cache
   go clean -modcache

   # Clean npm cache
   npm cache clean --force
   ```

4. **Frontend Build Failed**
   ```bash
   # Remove node_modules and reinstall
   rm -rf node_modules package-lock.json
   npm install
   ```

## 📝 API Documentation

### Authentication Endpoints

- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `POST /api/auth/refresh` - Refresh token

### Account Management

- `GET /api/accounts` - Get account list
- `POST /api/accounts` - Create account
- `GET /api/accounts/:id` - Get account details
- `PUT /api/accounts/:id` - Update account
- `DELETE /api/accounts/:id` - Delete account
- `POST /api/accounts/transfer` - Account transfer

### Transaction Management

- `GET /api/transactions` - Get transaction list
- `POST /api/transactions` - Create transaction
- `GET /api/transactions/:id` - Get transaction details
- `PUT /api/transactions/:id` - Update transaction
- `DELETE /api/transactions/:id` - Delete transaction
- `GET /api/transactions/search` - Search transactions

### Exchange Rate Service

- `GET /api/exchange-rates` - Get exchange rates
- `POST /api/exchange-rates/convert` - Currency conversion
- `GET /api/exchange-rates/history` - Historical exchange rates

### Statistical Analysis

- `GET /api/statistics/overview` - Overview statistics
- `GET /api/statistics/trends` - Trend analysis
- `GET /api/statistics/categories` - Category statistics

## 🤝 Contributing

1. Fork the project
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 📞 Support

If you encounter any issues or have questions, please:

1. Check the troubleshooting section in this documentation
2. Search existing Issues
3. Create a new Issue describing the problem

---

**Happy Coding! 🎉**
