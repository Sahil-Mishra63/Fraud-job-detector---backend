
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();
const dns = require('node:dns');

// Fix local Node.js DNS resolution for MongoDB Atlas.
if (process.env.NODE_ENV !== 'production') {
    dns.setServers(['8.8.8.8', '8.8.4.4']);
}
const session = require('express-session');
const { MongoStore } = require('connect-mongo');
const passport = require('./config/passport');

const jobAnalysisRoutes = require('./routes/jobAnalysis.routes');
const authRoutes = require('./routes/auth.routes');
const socialAuthRoutes = require('./routes/socialAuth.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const adminRoutes = require('./routes/admin.routes');

const app = express();

// Trust the hosting platform's reverse proxy in production.
if (process.env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
}

// Security middleware
app.use(helmet());

// MongoDB-backed sessions for Google OAuth state validation.
app.use(session({
    name: 'safejob.sid',
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
        mongoUrl: process.env.MONGO_URI,
        collectionName: 'sessions',
        ttl: 15 * 60
    }),
    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 15 * 60 * 1000
    }
}));

// Initialize Passport.
app.use(passport.initialize());

// Frontend communication
const allowedOrigins = [
    'http://localhost:4200',
    'https://safe-job-beryl.vercel.app',
    'https://safe-job-frontend.onrender.com'
];

app.use(cors({
    origin: function (origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// Request body parsing
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// API rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: 'draft-8',
    legacyHeaders: false
});

app.use('/api', limiter);

// Root route
app.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Fake Job Fraud Detector API is running'
    });
});

// Health check
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Backend is healthy',
        timestamp: new Date()
    });
});

// API routes
app.use('/api/job-analysis', jobAnalysisRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/auth', socialAuthRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/admin', adminRoutes);

// Server port
const PORT = process.env.PORT || 5000;

// Start server
const startServer = async () => {
    try {
        const connectDB = require('./config/database');

        await connectDB();

        app.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error('Server startup failed:', error.message);
        process.exit(1);
    }
};

startServer();
