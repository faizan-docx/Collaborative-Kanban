const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const AuditLog = sequelize.define('AuditLog', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  event_type: {
    type: DataTypes.ENUM(
      'card_created',
      'card_updated',
      'card_moved',
      'card_deleted',
      'column_created',
      'column_updated',
      'column_deleted',
      'board_created',
      'board_updated',
      'board_deleted',
      'user_joined',
      'user_left'
    ),
    allowNull: false
  },
  entity_type: {
    type: DataTypes.ENUM('card', 'column', 'board', 'user'),
    allowNull: false
  },
  entity_id: {
    type: DataTypes.UUID,
    allowNull: false
  },
  user_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  payload: {
    type: DataTypes.JSONB,
    allowNull: false,
    defaultValue: {}
  },
  board_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'boards',
      key: 'id'
    }
  }
}, {
  tableName: 'audit_logs',
  timestamps: true,
  indexes: [
    {
      fields: ['event_type']
    },
    {
      fields: ['entity_type', 'entity_id']
    },
    {
      fields: ['user_id']
    },
    {
      fields: ['board_id']
    },
    {
      fields: ['created_at']
    }
  ]
});

module.exports = AuditLog;
