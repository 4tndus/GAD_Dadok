const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

// 디렉토리 자동 생성 방어 코드 (클라우드 환경 대응)
const userUploadsDir = path.join(__dirname, '../../user_uploads');
const tempUploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(userUploadsDir)) {
  fs.mkdirSync(userUploadsDir, { recursive: true });
}
if (!fs.existsSync(tempUploadsDir)) {
  fs.mkdirSync(tempUploadsDir, { recursive: true });
}

const authRoutes = require('./routes/auth');
const meetingRoutes = require('./routes/meetings');
const bookRoutes = require('./routes/books');
const recordRoutes = require('./routes/records');
const ocrRoutes = require('./routes/ocr');
const discussionRoutes = require('./routes/discussions');
const profileRoutes = require('./routes/profile');
const onboardingRoutes = require('./routes/onboarding');
const questionsRoutes = require('./routes/questions');
const errorHandler = require('./middlewares/errorHandler');
const app = express();
app.disable('x-powered-by');
const db = require('./config/db');

// DB Connection Check
db.getConnection()
  .then(connection => {
    console.log('Database connected successfully');
    connection.release();
  })
  .catch(err => {
    console.error('Database connection failed:', err);
  });

// Middlewares
const allowedOrigins = [
  'http://localhost:5173',
  'https://dadok-ff089.web.app'
];

app.use(cors({
  origin: allowedOrigins,
}));
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(path.join(__dirname, '../../user_uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/meetings', meetingRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/records', recordRoutes);
app.use('/api/ocr', ocrRoutes);
app.use('/api/discussions', discussionRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/onboarding', onboardingRoutes);
app.use('/api/questions', questionsRoutes);

// 404 Handler
app.use((req, res, next) => {
  console.log(`404 Not Found: ${req.method} ${req.url}`);
  res.status(404).json({ 
    error: `Path ${req.url} not found on server`,
    method: req.method
  });
});

// Error Handling
app.use(errorHandler);

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
