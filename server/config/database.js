const { Sequelize } = require('sequelize');

// Prefer SQLite by default for local dev unless Postgres is explicitly configured
const isValidPostgresUrl = (value) => {
  if (typeof value !== 'string') return false;
  // Accept postgres:// or postgresql://
  return /^(postgres(ql)?:)\/\//i.test(value.trim());
};
const hasDbUrl = isValidPostgresUrl(process.env.DB_URL);
const forceSqlite = process.env.FORCE_SQLITE === '1';

let sequelize;

// Use Postgres only when an explicit, valid DB_URL is provided.
if (!forceSqlite && hasDbUrl) {
  sequelize = new Sequelize(
    process.env.DB_URL,
    {
      logging: process.env.NODE_ENV === 'development' ? console.log : false,
      pool: { max: 5, min: 0, acquire: 30000, idle: 10000 }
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
