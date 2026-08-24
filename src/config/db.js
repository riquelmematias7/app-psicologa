const { Pool } = require('pg');
require('dotenv').config();

// Configuramos la conexión usando variables de entorno
const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://postgres:tu_contraseña@localhost:5432/db_psicologia'
});

pool.on('connect', () => {
    console.log('📦 Conectado exitosamente a la base de datos PostgreSQL');
});

module.exports = pool;