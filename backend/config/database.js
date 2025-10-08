const sql = require('mssql');

// Database configuration
const config = {
    user: process.env.DB_USER || 'your_username',
    password: process.env.DB_PASSWORD || 'your_password',
    server: process.env.DB_SERVER || 'your_server_name', 
    database: process.env.DB_NAME || 'PMDA-Litmus',
    port: parseInt(process.env.DB_PORT) || 1433,
    options: {
        encrypt: process.env.DB_ENCRYPT === 'true' || false, // Use encryption
        trustServerCertificate: process.env.DB_TRUST_CERT === 'true' || true, // Change to false for production
        enableArithAbort: true,
        requestTimeout: 30000, // 30 seconds
        connectionTimeout: 30000, // 30 seconds
        pool: {
            max: 10,
            min: 0,
            idleTimeoutMillis: 30000
        }
    }
};

// Connection pool
let poolPromise;

const initializeDatabase = async () => {
    try {
        console.log('🔍 Attempting to connect to database...');
        console.log('🔍 Server:', config.server);
        console.log('🔍 Database:', config.database);
        console.log('🔍 User:', config.user);
        // Password is not logged for security

        if (!poolPromise) {
            poolPromise = new sql.ConnectionPool(config);
            poolPromise.on('error', err => {
                console.error('Database pool error:', err);
                poolPromise = null;
            });
            await poolPromise.connect();
            console.log('✅ Connected to MSSQL database successfully');
        }
        return poolPromise;
    } catch (error) {
        console.error('❌ Database connection failed:', error.message);
        console.error('❌ Full error:', error);
        poolPromise = null;
        throw error;
    }
};

// Query function with parameter support
const query = async (queryText, params = {}) => {
    try {
        const pool = await initializeDatabase();
        const request = pool.request();
        
        // Add parameters to the request
        Object.keys(params).forEach(key => {
            request.input(key, params[key]);
        });
        
        const result = await request.query(queryText);
        return result;
    } catch (error) {
        console.error('Query error:', error);
        throw error;
    }
};

// Test database connection
const testConnection = async () => {
    try {
        await query('SELECT 1 as test');
        console.log('✅ Database connection test successful');
        return true;
    } catch (error) {
        console.error('❌ Database connection test failed:', error.message);
        return false;
    }
};

// Close database connection
const closeConnection = async () => {
    try {
        if (poolPromise) {
            const pool = await poolPromise;
            await pool.close();
            poolPromise = null;
            console.log('📤 Database connection closed');
        }
    } catch (error) {
        console.error('Error closing database connection:', error);
    }
};

// Create the Cycle_Time_Rec table if it doesn't exist
const createTableIfNotExists = async () => {
    try {
        const createTableQuery = `
            IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Cycle_Time_Rec' AND xtype='U')
            CREATE TABLE [PMDA-Litmus].[dbo].[Cycle_Time_Rec] (
                [id] INT IDENTITY(1,1) PRIMARY KEY,
                [Part_Number] NVARCHAR(50) NOT NULL,
                [Part_Family] NVARCHAR(100) NOT NULL,
                [Machine_Number] NVARCHAR(50) NOT NULL,
                [Cell] NVARCHAR(10) NOT NULL,
                [Division] NVARCHAR(50) NOT NULL,
                [Cycle_Time] DECIMAL(10,2) NOT NULL,
                [Record_Date_UTC] DATETIME2 DEFAULT GETUTCDATE(),
                [Last_Updated_UTC] DATETIME2 DEFAULT GETUTCDATE()
            );
        `;
        
        await query(createTableQuery);
        console.log('✅ Table verification/creation completed');
    } catch (error) {
        console.error('❌ Error creating table:', error.message);
    }
};

// Initialize database on module load
const initialize = async () => {
    await initializeDatabase();
    await testConnection();
    await createTableIfNotExists();
};

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('\n🔄 Shutting down gracefully...');
    await closeConnection();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    console.log('\n🔄 Shutting down gracefully...');
    await closeConnection();
    process.exit(0);
});

module.exports = {
    query,
    testConnection,
    closeConnection,
    initialize,
    sql // Export sql object for advanced use cases
};