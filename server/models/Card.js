const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Card = sequelize.define('Card', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  title: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [1, 200]
    }
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  assignee: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  labels: {
    type: DataTypes.JSONB,
    defaultValue: []
  },
  due_date: {
    type: DataTypes.DATE,
    allowNull: true
  },
  column_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'columns',
      key: 'id'
    }
  },
  order: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  priority: {
    type: DataTypes.ENUM('low', 'medium', 'high', 'urgent'),
    defaultValue: 'medium'
  },
  estimated_hours: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: true
  },
  actual_hours: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: true
  }
}, {
  tableName: 'cards',
  timestamps: true,
  indexes: [
    {
      fields: ['column_id']
    },
    {
      fields: ['column_id', 'order']
    },
    {
      fields: ['assignee']
    },
    {
      fields: ['due_date']
    }
  ]
});

module.exports = Card;
