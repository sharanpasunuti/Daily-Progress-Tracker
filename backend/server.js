const express = require('express');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const taskRoutes = require('./routes/taskRoutes');
const plannerRoutes = require('./routes/plannerRoutes');
const focusRoutes = require('./routes/focusRoutes');

const app = express();

app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, '../frontend')));

app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/planner', plannerRoutes);
app.use('/api/focus', focusRoutes);

app.get('/api/health', (req, res) => {
    res.status(200).json({
        message: 'Daily Progress Tracker API is running'
    });
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// Always answer API errors with JSON, which the frontend expects
app.use('/api', (req, res) => {
    res.status(404).json({ message: 'API route not found' });
});

app.use((error, req, res, next) => {
    console.error(error);
    res.status(error.status || 500).json({ message: 'Request could not be processed' });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
        console.error('MONGO_URI and JWT_SECRET must be configured in backend/.env');
        process.exit(1);
    }

    await connectDB();

    app.listen(PORT, () => {
        console.log(`Daily Progress Tracker running successfully`);
    });
};

startServer();
