const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const Database = require('./database');

const app = express();
const PORT = 3000;
const db = new Database();

app.use(cors());
app.use(bodyParser.json());
app.use(express.static('.'));

// Registration
app.post('/api/register', async (req, res) => {
    try {
        const { username, password, email } = req.body;
        const result = await db.register(username, password, email);
        res.json(result);
    } catch (error) {
        res.json(error);
    }
});

// Login
app.post('/api/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const ip = req.ip || req.connection.remoteAddress;
        const userAgent = req.get('User-Agent') || 'unknown';
        
        const result = await db.login(username, password, ip, userAgent);
        res.json(result);
    } catch (error) {
        res.json(error);
    }
});

// View login logs
app.get('/api/login-logs', async (req, res) => {
    const logs = await db.getLoginLogs();
    res.json(logs);
});

app.listen(PORT, () => {
    console.log(`🚀 Server: http://localhost:${PORT}`);
    console.log(`📊 Logs: http://localhost:${PORT}/api/login-logs`);
});

