const express = require('express');
const { Board, Column, User, AuditLog } = require('../models');
const router = express.Router();

// Get all boards
router.get('/', async (req, res) => {
  try {
    const boards = await Board.findAll({
      include: [
        { model: User, as: 'owner', attributes: ['id', 'name', 'email'] },
        { model: Column, as: 'columns', include: ['cards'] }
      ],
      order: [['createdAt', 'DESC']]
    });
    res.json(boards);
  } catch (error) {
    console.error('Error fetching boards:', error);
    res.status(500).json({ error: 'Failed to fetch boards' });
  }
});

// Get board by ID
router.get('/:id', async (req, res) => {
  try {
    const board = await Board.findByPk(req.params.id, {
      include: [
        { model: User, as: 'owner', attributes: ['id', 'name', 'email'] },
        { 
          model: Column, 
          as: 'columns',
          include: [
            {
              model: Card,
              as: 'cards',
              include: [
                { model: User, as: 'assigneeUser', attributes: ['id', 'name', 'email'] }
              ],
              order: [['order', 'ASC']]
            }
          ],
          order: [['order', 'ASC']]
        }
      ]
    });

    if (!board) {
      return res.status(404).json({ error: 'Board not found' });
    }

    res.json(board);
  } catch (error) {
    console.error('Error fetching board:', error);
    res.status(500).json({ error: 'Failed to fetch board' });
  }
});

// Create new board
router.post('/', async (req, res) => {
  try {
    const { title, description, owner_id, is_public = false } = req.body;

    if (!title || !owner_id) {
      return res.status(400).json({ error: 'Title and owner_id are required' });
    }

    const board = await Board.create({
      title,
      description,
      owner_id,
      is_public
    });

    // Create default columns
    const defaultColumns = [
      { title: 'To Do', order: 0, board_id: board.id, color: '#6B7280' },
      { title: 'In Progress', order: 1, board_id: board.id, color: '#3B82F6' },
      { title: 'Done', order: 2, board_id: board.id, color: '#10B981' }
    ];

    await Column.bulkCreate(defaultColumns);

    // Log the creation
    await AuditLog.create({
      event_type: 'board_created',
      entity_type: 'board',
      entity_id: board.id,
      user_id: owner_id,
      board_id: board.id,
      payload: { title, description, is_public }
    });

    const createdBoard = await Board.findByPk(board.id, {
      include: [
        { model: User, as: 'owner', attributes: ['id', 'name', 'email'] },
        { model: Column, as: 'columns' }
      ]
    });

    res.status(201).json(createdBoard);
  } catch (error) {
    console.error('Error creating board:', error);
    res.status(500).json({ error: 'Failed to create board' });
  }
});

// Update board
router.put('/:id', async (req, res) => {
  try {
    const { title, description, is_public, settings } = req.body;
    const board = await Board.findByPk(req.params.id);

    if (!board) {
      return res.status(404).json({ error: 'Board not found' });
    }

    const oldData = {
      title: board.title,
      description: board.description,
      is_public: board.is_public,
      settings: board.settings
    };

    await board.update({
      title: title || board.title,
      description: description !== undefined ? description : board.description,
      is_public: is_public !== undefined ? is_public : board.is_public,
      settings: settings || board.settings
    });

    // Log the update
    await AuditLog.create({
      event_type: 'board_updated',
      entity_type: 'board',
      entity_id: board.id,
      user_id: req.body.user_id, // Assuming user_id is passed in request
      board_id: board.id,
      payload: { oldData, newData: req.body }
    });

    res.json(board);
  } catch (error) {
    console.error('Error updating board:', error);
    res.status(500).json({ error: 'Failed to update board' });
  }
});

// Delete board
router.delete('/:id', async (req, res) => {
  try {
    const board = await Board.findByPk(req.params.id);

    if (!board) {
      return res.status(404).json({ error: 'Board not found' });
    }

    // Log the deletion
    await AuditLog.create({
      event_type: 'board_deleted',
      entity_type: 'board',
      entity_id: board.id,
      user_id: req.body.user_id, // Assuming user_id is passed in request
      board_id: board.id,
      payload: { title: board.title }
    });

    await board.destroy();
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting board:', error);
    res.status(500).json({ error: 'Failed to delete board' });
  }
});

module.exports = router;
