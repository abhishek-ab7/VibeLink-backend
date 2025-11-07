# 🚀 VibeLink Backend API

Complete, production-ready Node.js/Express backend for VibeLink dating app with MongoDB, JWT authentication, Razorpay payments, real-time notifications, and more.

## 📋 Features

✅ **Authentication & Authorization**
- JWT-based authentication with refresh tokens
- Email verification
- Password reset functionality
- Role-based access control (male/female)

✅ **User Management**
- Complete profile CRUD operations
- Avatar upload with Cloudinary
- Profile browsing with advanced filters
- Vibe score calculation
- Block/unblock users

✅ **Interest System** (Core Feature)
- Token-based interest sending (male → female)
- Accept/decline interests
- Match notifications
- Interest history

✅ **Wallet & Payments**
- Razorpay integration for token purchases
- Transaction history
- Earnings tracking (female users)
- Withdrawal requests

✅ **Verification System**
- ID document + selfie verification
- 3-level safety verification
- Admin approval workflow

✅ **Notifications**
- Real-time notifications with Socket.io
- Push notifications ready
- Email notifications
- Notification preferences

✅ **Security**
- Helmet.js security headers
- Rate limiting
- MongoDB injection prevention
- Input validation
- CORS protection

✅ **Performance**
- Response compression
- Database indexing
- Query optimization
- Caching-ready architecture

---

## 🛠️ Tech Stack

- **Runtime:** Node.js 18+
- **Framework:** Express.js 4.x
- **Database:** MongoDB (Mongoose ODM)
- **Authentication:** JWT (jsonwebtoken)
- **File Upload:** Multer + Cloudinary
- **Payments:** Razorpay
- **Real-time:** Socket.io
- **Email:** Nodemailer
- **Logging:** Winston
- **Security:** Helmet, express-rate-limit, express-mongo-sanitize

---

## 📦 Installation

### Prerequisites
- Node.js >= 18.0.0
- MongoDB (local or Atlas)
- Cloudinary account
- Razorpay account

### Steps

1. **Clone the repository**
```bash
cd backend
```

2. **Install dependencies**
```bash
npm install
```

3. **Setup environment variables**
```bash
cp .env.example .env
# Edit .env with your credentials
```

4. **Start MongoDB** (if local)
```bash
mongod
```

5. **Run the server**
```bash
# Development
npm run dev

# Production
npm start
```

The API will be available at `http://localhost:5000`

---

## 🔧 Environment Variables

Create a `.env` file in the backend directory:

```env
# Server
NODE_ENV=development
PORT=5000
API_URL=http://localhost:5000
FRONTEND_URL=http://localhost:3000

# Database
MONGODB_URI=mongodb://localhost:27017/vibelink

# JWT
JWT_SECRET=your_super_secret_jwt_key_change_this
JWT_REFRESH_SECRET=your_refresh_token_secret
JWT_EXPIRE=7d
JWT_REFRESH_EXPIRE=30d

# Email
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
EMAIL_FROM=VibeLink <noreply@vibelink.com>

# Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Razorpay
RAZORPAY_KEY_ID=your_key_id
RAZORPAY_KEY_SECRET=your_key_secret

# Pricing
TOKEN_PRICE_100=99
TOKEN_PRICE_200=189
TOKEN_PRICE_500=449
TOKEN_PRICE_1000=799
COMMISSION_RATE=0.80
```

---

## 📚 API Documentation

### Base URL
```
http://localhost:5000/api
```

### Authentication Endpoints

#### Register User
```http
POST /api/auth/signup
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "gender": "male",
  "age": 25,
  "city": "Mumbai",
  "interests": ["Travel", "Food"]
}
```

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}
```

#### Get Current User
```http
GET /api/auth/me
Authorization: Bearer <token>
```

#### Logout
```http
POST /api/auth/logout
Authorization: Bearer <token>
```

#### Refresh Token
```http
POST /api/auth/refresh
Content-Type: application/json

{
  "refreshToken": "<refresh_token>"
}
```

---

### User Endpoints

#### Get User Profile
```http
GET /api/users/profile/:userId
Authorization: Bearer <token>
```

#### Update Profile
```http
PUT /api/users/profile
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "John Updated",
  "bio": "Love traveling!",
  "interests": ["Travel", "Food", "Music"]
}
```

#### Upload Avatar
```http
POST /api/users/avatar
Authorization: Bearer <token>
Content-Type: multipart/form-data

avatar: <file>
```

#### Browse Profiles
```http
GET /api/users/browse?gender=female&minAge=21&maxAge=30&city=Mumbai&verifiedOnly=true&page=1&limit=12
Authorization: Bearer <token>
```

#### Block User
```http
POST /api/users/block/:userId
Authorization: Bearer <token>
```

---

### Interest Endpoints

#### Send Interest (Male only)
```http
POST /api/interests/send
Authorization: Bearer <token>
Content-Type: application/json

{
  "receiverId": "user_id_here",
  "tokensOffered": 3,
  "message": "Hi! Would love to connect"
}
```

#### Get Received Interests (Female only)
```http
GET /api/interests/received?status=pending&page=1&limit=20
Authorization: Bearer <token>
```

#### Get Sent Interests (Male only)
```http
GET /api/interests/sent?status=pending&page=1&limit=20
Authorization: Bearer <token>
```

#### Accept Interest (Female only)
```http
PUT /api/interests/:interestId/accept
Authorization: Bearer <token>
Content-Type: application/json

{
  "message": "Thanks! Let's chat"
}
```

#### Decline Interest (Female only)
```http
PUT /api/interests/:interestId/decline
Authorization: Bearer <token>
```

#### Get Matches
```http
GET /api/interests/matches/all?page=1&limit=20
Authorization: Bearer <token>
```

---

### Wallet Endpoints

#### Get Token Packages (Male only)
```http
GET /api/wallet/packages
Authorization: Bearer <token>
```

#### Create Payment Order (Male only)
```http
POST /api/wallet/create-order
Authorization: Bearer <token>
Content-Type: application/json

{
  "tokens": 200
}
```

#### Verify Payment (Male only)
```http
POST /api/wallet/verify-payment
Authorization: Bearer <token>
Content-Type: application/json

{
  "razorpay_order_id": "order_xxx",
  "razorpay_payment_id": "pay_xxx",
  "razorpay_signature": "signature_xxx"
}
```

#### Get Wallet Balance
```http
GET /api/wallet/balance
Authorization: Bearer <token>
```

#### Get Transactions
```http
GET /api/wallet/transactions?type=purchase&page=1&limit=20
Authorization: Bearer <token>
```

#### Request Withdrawal (Female only)
```http
POST /api/wallet/withdraw
Authorization: Bearer <token>
Content-Type: application/json

{
  "amount": 500,
  "method": "upi",
  "accountDetails": {
    "upiId": "user@paytm"
  }
}
```

#### Get Earnings Summary (Female only)
```http
GET /api/wallet/earnings
Authorization: Bearer <token>
```

---

### Verification Endpoints

#### Submit Verification
```http
POST /api/verification/submit
Authorization: Bearer <token>
Content-Type: multipart/form-data

idDocument: <file>
selfie: <file>
```

#### Get Verification Status
```http
GET /api/verification/status
Authorization: Bearer <token>
```

---

### Notification Endpoints

#### Get Notifications
```http
GET /api/notifications?type=interest_received&isRead=false&page=1&limit=20
Authorization: Bearer <token>
```

#### Mark as Read
```http
PUT /api/notifications/:notificationId/read
Authorization: Bearer <token>
```

#### Mark All as Read
```http
PUT /api/notifications/read-all
Authorization: Bearer <token>
```

#### Delete Notification
```http
DELETE /api/notifications/:notificationId
Authorization: Bearer <token>
```

#### Get Unread Count
```http
GET /api/notifications/unread-count
Authorization: Bearer <token>
```

---

## 🗄️ Database Models

### User Model
- Basic info (name, email, password, gender, age, city)
- Profile details (bio, interests, avatar)
- Verification status
- Token balance & earnings
- Blocked users list
- Preferences

### Interest Model
- Sender & receiver references
- Tokens offered (1-5)
- Status (pending, accepted, declined, expired)
- Match details
- Timestamps

### Transaction Model
- User reference
- Type (purchase, spend, earn, withdraw)
- Amount & tokens
- Payment gateway details
- Withdrawal details

### Notification Model
- User reference
- Type & priority
- Title & message
- Related entities (user, interest, transaction)
- Read status

---

## 🔒 Security Features

- **JWT Authentication:** Secure token-based auth with refresh tokens
- **Password Hashing:** bcrypt with salt rounds
- **Rate Limiting:** Prevents brute force attacks
- **MongoDB Injection Prevention:** Input sanitization
- **XSS Protection:** Helmet.js security headers
- **CORS:** Configurable allowed origins
- **Input Validation:** express-validator for all inputs

---

## 🚀 Deployment

### Deploy to Railway

1. **Install Railway CLI**
```bash
npm install -g @railway/cli
```

2. **Login**
```bash
railway login
```

3. **Initialize**
```bash
railway init
```

4. **Add MongoDB**
```bash
railway add
# Select MongoDB
```

5. **Set environment variables**
```bash
railway variables set JWT_SECRET=your_secret
# Set all variables from .env
```

6. **Deploy**
```bash
railway up
```

### Deploy to Heroku

1. **Create Heroku app**
```bash
heroku create vibelink-api
```

2. **Add MongoDB Atlas**
```bash
heroku addons:create mongolab:sandbox
```

3. **Set config vars**
```bash
heroku config:set JWT_SECRET=your_secret
# Set all environment variables
```

4. **Deploy**
```bash
git push heroku main
```

### Deploy to DigitalOcean/AWS

1. Setup Ubuntu server
2. Install Node.js 18+
3. Install MongoDB
4. Clone repository
5. Install dependencies
6. Setup PM2 for process management
7. Configure Nginx reverse proxy
8. Setup SSL with Let's Encrypt

---

## 📊 Performance Optimization

- **Database Indexing:** Optimized queries with indexes
- **Response Compression:** gzip compression enabled
- **Pagination:** All list endpoints support pagination
- **Query Optimization:** Selective field projection
- **Caching:** Redis-ready architecture

---

## 🧪 Testing

```bash
# Run tests
npm test

# Run with coverage
npm run test:coverage
```

---

## 📝 Logging

Logs are stored in `logs/` directory:
- `combined.log` - All logs
- `error.log` - Error logs only

Winston logger configuration in `src/config/logger.js`

---

## 🔄 API Response Format

### Success Response
```json
{
  "success": true,
  "message": "Operation successful",
  "data": {
    // Response data
  }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Error message",
  "errors": [
    {
      "field": "email",
      "message": "Valid email is required"
    }
  ]
}
```

---

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open Pull Request

---

## 📄 License

MIT License - See LICENSE file for details

---

## 📞 Support

For issues and questions:
- GitHub Issues: [Create Issue](https://github.com/abhishek-ab7/VibeLink/issues)
- Email: support@vibelink.com

---

**Built with ❤️ for real connections**

**VibeLink - Real Connections. No Small Talk.**
# VibeLink-backend
