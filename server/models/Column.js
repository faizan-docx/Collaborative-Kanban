const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Column = sequelize.define('Column', {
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
      len: [1, 100]
    }
  },
  order: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  board_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'boards',
      key: 'id'
    }
  },
  color: {
    type: DataTypes.STRING,
    defaultValue: '#3B82F6',
    validate: {
      is: /^#[0-9A-F]{6}$/i
    }
  },
  max_cards: {
    type: DataTypes.INTEGER,
    allowNull: true
  }
}, {
  tableName: 'columns',
  timestamps: true,
  indexes: [
    {
      fields: ['board_id']
    },
    {
      fields: ['board_id', 'order']
    }
  ]
});

module.exports = Column;
