const { Sequelize } = require('sequelize');

// Prefer SQLite by default for local dev unless Postgres is explicitly configured
const hasDbUrl = typeof process.env.DB_URL === 'string' && /^postgres/i.test(process.env.DB_URL);
const hasDbHost = [process.env.DB_HOST, process.env.DB_NAME, process.env.DB_USER]
  .every((v) => typeof v === 'string' && v.trim().length > 0);
const forceSqlite = process.env.FORCE_SQLITE === '1';

let sequelize;

if (!forceSqlite && (hasDbUrl || hasDbHost)) {
  sequelize = new Sequelize(
    process.env.DB_URL || {
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      database: process.env.DB_NAME,
      username: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      dialect: 'postgres',
      logging: process.env.NODE_ENV === 'development' ? console.log : false,
      pool: {
        max: 5,
        min: 0,
        acquire: 30000,
        idle: 10000
      }
    }
  );
} else {
  // SQLite database stored in project folder
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: process.env.SQLITE_PATH || 'database.sqlite',
    logging: process.env.NODE_ENV === 'development' ? console.log : false
  });
}

module.exports = { sequelize };
