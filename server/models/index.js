const { sequelize } = require('../config/database');
const User = require('./User');
const Board = require('./Board');
const Column = require('./Column');
const Card = require('./Card');
const AuditLog = require('./AuditLog');

// Define associations
User.hasMany(Board, { foreignKey: 'owner_id', as: 'ownedBoards' });
Board.belongsTo(User, { foreignKey: 'owner_id', as: 'owner' });

Board.hasMany(Column, { foreignKey: 'board_id', as: 'columns' });
Column.belongsTo(Board, { foreignKey: 'board_id', as: 'board' });

Column.hasMany(Card, { foreignKey: 'column_id', as: 'cards' });
Card.belongsTo(Column, { foreignKey: 'column_id', as: 'column' });

User.hasMany(Card, { foreignKey: 'assignee', as: 'assignedCards' });
Card.belongsTo(User, { foreignKey: 'assignee', as: 'assigneeUser' });

User.hasMany(AuditLog, { foreignKey: 'user_id', as: 'auditLogs' });
AuditLog.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

Board.hasMany(AuditLog, { foreignKey: 'board_id', as: 'auditLogs' });
AuditLog.belongsTo(Board, { foreignKey: 'board_id', as: 'board' });

// Many-to-many relationship for board members (if needed later)
// User.belongsToMany(Board, { through: 'BoardMembers', as: 'memberBoards' });
// Board.belongsToMany(User, { through: 'BoardMembers', as: 'members' });

module.exports = {
  sequelize,
  User,
  Board,
  Column,
  Card,
  AuditLog
};
