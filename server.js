const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const Database = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;
const db = new Database();

app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true }));

// API ROUTES FIRST
app.post('/api/register', async (req, res) => {
    try {
        const { username, password, email } = req.body;
        const result = await db.register(username, password, email);
        res.json(result);
    } catch (error) {
        res.json(error);
    }
});

app.post('/api/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const ip = req.ip || 'unknown';
        const result = await db.login(username, password, ip, req.get('User-Agent'));
        res.json(result);
    } catch (error) {
        res.json(error);
    }
});

app.get('/api/login-logs', async (req, res) => {
    const logs = await db.getLoginLogs();
    res.json(logs);
});

// STATIC FILES & CATCH-ALL LAST
app.use(express.static(path.join(__dirname)));
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'login.html'));
});

const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server running on port ${PORT}`);
});

