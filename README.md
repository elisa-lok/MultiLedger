# MultiLedger

A comprehensive multi-currency accounting system that supports multiple currencies, exchange rate conversion, statistical analysis, and more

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


<img width="1114" height="741" alt="image" src="https://github.com/user-attachments/assets/e38da34b-b031-49c8-8d61-c89d7df82d97" />

<img width="1021" height="851" alt="image" src="https://github.com/user-attachments/assets/5702e18a-a06b-4383-bd69-e8d50e667ee5" />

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
DATABASE_URL=
JWT_SECRET=
ENVIRONMENT=development

# Logging configuration
LOG_LEVEL=debug
LOG_FORMAT=text
LOG_OUTPUT=both
LOG_FILE_PATH=logs/app.log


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

## 🚀 Start the Project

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

## 🧪 Running Tests

### Backend Tests

```bash
cd backend
go test -v ./...
```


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

