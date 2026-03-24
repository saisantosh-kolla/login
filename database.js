const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');

class Database {
    constructor() {
        this.db = new sqlite3.Database('./users.db');
        this.init();
    }

    init() {
        this.db.serialize(() => {
            // Users table
            this.db.run(`CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                email TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`);
            
            // Login logs table - tracks EVERY login attempt
            this.db.run(`CREATE TABLE IF NOT EXISTS login_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                username TEXT NOT NULL,
                success BOOLEAN NOT NULL,
                ip_address TEXT,
                user_agent TEXT,
                login_time DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users (id)
            )`);
        });
    }

    async register(username, password, email = null) {
        return new Promise((resolve, reject) => {
            // Check if user exists
            this.db.get('SELECT id FROM users WHERE username = ?', [username], (err, user) => {
                if (user) {
                    reject({ 
                        success: false, 
                        message: 'You already created the account' 
                    });
                    return;
                }
                
                // Create new user
                const hashedPassword = bcrypt.hashSync(password, 12);
                this.db.run(
                    'INSERT INTO users (username, password, email) VALUES (?, ?, ?)',
                    [username, hashedPassword, email],
                    function(err) {
                        if (err) reject({ success: false, message: 'Registration failed' });
                        else resolve({ 
                            success: true, 
                            message: 'Account created successfully',
                            userId: this.lastID 
                        });
                    }
                );
            });
        });
    }

    async login(username, password, ip = 'localhost', userAgent = 'browser') {
        return new Promise((resolve, reject) => {
            this.db.get(
                'SELECT * FROM users WHERE username = ?',
                [username],
                async (err, user) => {
                    if (err || !user) {
                        // Log failed attempt
                        this.logLoginAttempt(null, username, false, ip, userAgent);
                        reject({ 
                            success: false, 
                            message: 'You login credentials are wrong' 
                        });
                        return;
                    }
                    
                    const isValid = bcrypt.compareSync(password, user.password);
                    
                    // Log attempt (success or failure)
                    this.logLoginAttempt(user.id, username, isValid, ip, userAgent);
                    
                    if (isValid) {
                        resolve({ 
                            success: true, 
                            message: 'Congratulations! You have been successfully logged in',
                            user: { id: user.id, username: user.username }
                        });
                    } else {
                        reject({ 
                            success: false, 
                            message: 'You login credentials are wrong' 
                        });
                    }
                }
            );
        });
    }

    logLoginAttempt(userId, username, success, ip, userAgent) {
        this.db.run(
            'INSERT INTO login_logs (user_id, username, success, ip_address, user_agent) VALUES (?, ?, ?, ?, ?)',
            [userId, username, success, ip, userAgent]
        );
    }

    async getLoginLogs() {
        return new Promise((resolve) => {
            this.db.all(`
                SELECT l.*, u.username 
                FROM login_logs l 
                LEFT JOIN users u ON l.user_id = u.id 
                ORDER BY l.login_time DESC 
                LIMIT 50
            `, (err, rows) => {
                resolve(rows);
            });
        });
    }
}

module.exports = Database;

