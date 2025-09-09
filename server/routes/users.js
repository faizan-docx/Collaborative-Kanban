const express = require('express');
const { User, Board, Card, AuditLog } = require('../models');
const router = express.Router();

// Get all users
router.get('/', async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: ['id', 'name', 'email', 'online_status', 'last_seen'],
      order: [['name', 'ASC']]
    });
    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Get user by ID
router.get('/:id', async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id, {
      attributes: ['id', 'name', 'email', 'online_status', 'last_seen'],
      include: [
        { 
          model: Board, 
          as: 'ownedBoards', 
          attributes: ['id', 'title', 'createdAt'] 
        },
        { 
          model: Card, 
          as: 'assignedCards', 
          attributes: ['id', 'title', 'due_date', 'priority'],
          include: [
            { 
              model: Column, 
              as: 'column', 
              attributes: ['id', 'title'],
              include: [
                { 
                  model: Board, 
                  as: 'board', 
                  attributes: ['id', 'title'] 
                }
              ]
            }
          ]
        }
      ]
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// Create new user
router.post('/', async (req, res) => {
  try {
    const { name, email } = req.body;

    if (!name || !email) {
      return res.status(400).json({ error: 'Name and email are required' });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(409).json({ error: 'User with this email already exists' });
    }

    const user = await User.create({
      name,
      email,
      online_status: true,
      last_seen: new Date()
    });

    res.status(201).json({
      id: user.id,
      name: user.name,
      email: user.email,
      online_status: user.online_status,
      last_seen: user.last_seen
    });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// Update user
router.put('/:id', async (req, res) => {
  try {
    const { name, email, online_status } = req.body;
    const user = await User.findByPk(req.params.id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const oldData = {
      name: user.name,
      email: user.email,
      online_status: user.online_status
    };

    await user.update({
      name: name || user.name,
      email: email || user.email,
      online_status: online_status !== undefined ? online_status : user.online_status,
      last_seen: new Date()
    });

    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      online_status: user.online_status,
      last_seen: user.last_seen
    });
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// Update user online status
router.put('/:id/status', async (req, res) => {
  try {
    const { online_status } = req.body;
    const user = await User.findByPk(req.params.id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    await user.update({
      online_status: online_status !== undefined ? online_status : user.online_status,
      last_seen: new Date()
    });

    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      online_status: user.online_status,
      last_seen: user.last_seen
    });
  } catch (error) {
    console.error('Error updating user status:', error);
    res.status(500).json({ error: 'Failed to update user status' });
  }
});

// Get user's audit logs
router.get('/:id/audit-logs', async (req, res) => {
  try {
    const { limit = 50, offset = 0 } = req.query;
    
    const auditLogs = await AuditLog.findAndCountAll({
      where: { user_id: req.params.id },
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
      include: [
        { 
          model: Board, 
          as: 'board', 
          attributes: ['id', 'title'] 
        }
      ]
    });

    res.json({
      logs: auditLogs.rows,
      total: auditLogs.count,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });
  } catch (error) {
    console.error('Error fetching user audit logs:', error);
    res.status(500).json({ error: 'Failed to fetch audit logs' });
  }
});

module.exports = router;
