// Database connection configuration and pooling
const sql = require('mssql');

// SECURITY NOTE: Connection string is hardcoded here because this is a personal project
// with no web exposure. In a real production database, this would NEVER be hardcoded.
// Yes, this is committed to git. No, there is no actual sensitive data here.
const config = {
  server: 'localhost',
  port: 1433,
  database: 'LoadBalancerDB',
  user: 'loadbalancer_user',
  password: 'Password123!',
  options: {
    encrypt: false,
    trustServerCertificate: true,
    enableArithAbort: true
  }
};

let poolConnection = null;

async function getConnection() {
  try {
    if (!poolConnection) {
      poolConnection = new sql.ConnectionPool(config);
      await poolConnection.connect();
      console.log('Database connected successfully');
    }
    return poolConnection;
  } catch (error) {
    console.error('Database connection error:', error.message);
    throw error;
  }
}

async function closeConnection() {
  try {
    if (poolConnection) {
      await poolConnection.close();
      console.log('Database connection closed');
    }
  } catch (error) {
    console.error('Error closing database connection:', error.message);
  }
}

module.exports = {
  getConnection,
  closeConnection,
  sql
};
