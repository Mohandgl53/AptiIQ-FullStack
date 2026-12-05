# AptIQ Backend API

Production-grade backend for the AptIQ aptitude learning platform built with Node.js, Express, TypeScript, PostgreSQL, and Redis.

## 🚀 Features

- **Authentication**: JWT with refresh tokens, account lockout protection
- **Test Engine**: Real-time test taking with anti-cheat mechanisms
- **Learning System**: Subjects, chapters, lessons with progress tracking
- **Security**: Helmet, CORS, rate limiting, password strength validation
- **Database**: PostgreSQL with Prisma ORM
- **Caching**: Redis for sessions and leaderboards
- **Logging**: Winston for structured logging
- **Validation**: Zod schemas for request validation

## 📋 Prerequisites

- Node.js 18+
- PostgreSQL 15+
- Redis 7+
- Docker & Docker Compose (optional)

## 🛠️ Installation

### Option 1: Docker (Recommended)

```bash
# Start PostgreSQL and Redis
docker-compose up -d

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# Seed database
npm run prisma:seed

# Start development server
npm run dev
```

### Option 2: Local Setup

```bash
# Install PostgreSQL and Redis locally

# Install dependencies
npm install

# Configure .env with your database credentials
cp .env.example .env

# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# Seed database
npm run prisma:seed

# Start development server
npm run dev
```

## 🔧 Environment Variables

Create a `.env` file:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/aptiq?schema=public"
JWT_ACCESS_SECRET="your-secret-here"
JWT_REFRESH_SECRET="your-refresh-secret-here"
REDIS_HOST="localhost"
REDIS_PORT="6379"
PORT="3000"
NODE_ENV="development"
CORS_ORIGIN="http://localhost:5173,http://127.0.0.1:5173"
UPLOADS_DIR="./uploads"
```

`CORS_ORIGIN` accepts a comma-separated list of exact frontend origins. In production, set it to the deployed frontend origin(s). Configure `UPLOADS_DIR` to a persistent mounted volume; uploaded files are stored on disk and are not durable on hosts with ephemeral filesystems.

Generate secure secrets:
```bash
openssl rand -base64 32
```

## 📚 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - Logout

### Tests
- `POST /api/tests/start` - Start a new test
- `GET /api/tests/:testId` - Get test details
- `POST /api/tests/:testId/answer` - Save answer
- `POST /api/tests/:testId/submit` - Submit test
- `POST /api/tests/:testId/violation` - Record violation
- `GET /api/tests/user/history` - Get user test history

### Learning
- `GET /api/learning/subjects` - Get all subjects
- `GET /api/learning/subjects/:subjectId/chapters` - Get chapters
- `GET /api/learning/chapters/:chapterId/lessons` - Get lessons
- `GET /api/learning/lessons/:lessonId` - Get lesson details
- `POST /api/learning/lessons/:lessonId/complete` - Mark lesson complete
- `GET /api/learning/progress` - Get user progress

### Health
- `GET /api/health` - Health check

## 🧪 Testing

```bash
# Run tests (when implemented)
npm test
```

## 📦 Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run prisma:generate` - Generate Prisma client
- `npm run prisma:migrate` - Run database migrations
- `npm run prisma:studio` - Open Prisma Studio
- `npm run prisma:seed` - Seed database

## 🏗️ Project Structure

```
backend/
├── src/
│   ├── config/          # Database, Redis, Logger
│   ├── controllers/     # Request handlers
│   ├── services/        # Business logic
│   ├── repositories/    # Data access layer
│   ├── middleware/      # Auth, validation, error handling
│   ├── routes/          # API routes
│   ├── utils/           # Utilities (JWT, bcrypt, errors)
│   └── index.ts         # App entry point
├── prisma/
│   ├── schema.prisma    # Database schema
│   └── seed.ts          # Seed data
├── logs/                # Log files
├── docker-compose.yml   # Docker services
├── Dockerfile           # Docker image
└── package.json
```

## 🔐 Security Features

- JWT access tokens (15min expiry)
- Refresh tokens (7 day expiry)
- Password strength validation
- Account lockout after 5 failed attempts
- Rate limiting on all endpoints
- Helmet security headers
- CORS configuration
- Request logging

## 📊 Database Schema

- Users (with authentication)
- Subjects, Chapters, Lessons
- Questions (with difficulty levels)
- Tests (with anti-cheat tracking)
- Test Answers
- Violations
- Lesson Progress
- Badges & User Badges
- Refresh Tokens

## 🚀 Deployment

### Build for production

```bash
npm run build
```

### Run production server

```bash
npm start
```

### Docker deployment

```bash
docker build -t aptiq-backend .
docker run -p 3000:3000 --env-file .env aptiq-backend
```

## 📝 Test Credentials

After seeding:
- Admin: `admin@aptiq.com` / `Admin@123`
- Student: `student@test.com` / `Student@123`

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a pull request

## 📄 License

This project is for educational purposes.

## 🐛 Troubleshooting

### Database connection issues
```bash
# Check PostgreSQL is running
docker ps

# View logs
docker logs aptiq-postgres
```

### Redis connection issues
```bash
# Check Redis is running
docker ps

# Test connection
redis-cli ping
```

### Migration issues
```bash
# Reset database (WARNING: deletes all data)
npx prisma migrate reset

# Re-run migrations
npm run prisma:migrate
```

## 📧 Support

For issues and questions, please open an issue on GitHub.

---

Built with ❤️ using Node.js + TypeScript + PostgreSQL + Redis
