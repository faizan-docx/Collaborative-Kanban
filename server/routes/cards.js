const express = require('express');
const { Card, Column, User, Board, AuditLog } = require('../models');
const router = express.Router();

// Get all cards for a column
router.get('/column/:columnId', async (req, res) => {
  try {
    const cards = await Card.findAll({
      where: { column_id: req.params.columnId },
      include: [
        { model: User, as: 'assigneeUser', attributes: ['id', 'name', 'email'] },
        { model: Column, as: 'column' }
      ],
      order: [['order', 'ASC']]
    });

    res.json(cards);
  } catch (error) {
    console.error('Error fetching cards:', error);
    res.status(500).json({ error: 'Failed to fetch cards' });
  }
});

// Get card by ID
router.get('/:id', async (req, res) => {
  try {
    const card = await Card.findByPk(req.params.id, {
      include: [
        { model: User, as: 'assigneeUser', attributes: ['id', 'name', 'email'] },
        { 
          model: Column, 
          as: 'column',
          include: [{ model: Board, as: 'board' }]
        }
      ]
    });

    if (!card) {
      return res.status(404).json({ error: 'Card not found' });
    }

    res.json(card);
  } catch (error) {
    console.error('Error fetching card:', error);
    res.status(500).json({ error: 'Failed to fetch card' });
  }
});

// Create new card
router.post('/', async (req, res) => {
  try {
    const { 
      title, 
      description, 
      column_id, 
      assignee, 
      labels = [], 
      due_date, 
      priority = 'medium',
      estimated_hours 
    } = req.body;

    if (!title || !column_id) {
      return res.status(400).json({ error: 'Title and column_id are required' });
    }

    // Get the highest order for this column
    const lastCard = await Card.findOne({
      where: { column_id },
      order: [['order', 'DESC']]
    });

    const order = lastCard ? lastCard.order + 1 : 0;

    const card = await Card.create({
      title,
      description,
      column_id,
      assignee,
      labels,
      due_date,
      order,
      priority,
      estimated_hours
    });

    // Get the board_id for audit log
    const column = await Column.findByPk(column_id);

    // Log the creation
    await AuditLog.create({
      event_type: 'card_created',
      entity_type: 'card',
      entity_id: card.id,
      user_id: req.body.user_id,
      board_id: column.board_id,
      payload: { 
        title, 
        column_id, 
        assignee, 
        labels, 
        due_date, 
        priority,
        estimated_hours 
      }
    });

    const createdCard = await Card.findByPk(card.id, {
      include: [
        { model: User, as: 'assigneeUser', attributes: ['id', 'name', 'email'] },
        { model: Column, as: 'column' }
      ]
    });

    res.status(201).json(createdCard);
  } catch (error) {
    console.error('Error creating card:', error);
    res.status(500).json({ error: 'Failed to create card' });
  }
});

// Update card
router.put('/:id', async (req, res) => {
  try {
    const { 
      title, 
      description, 
      assignee, 
      labels, 
      due_date, 
      priority,
      estimated_hours,
      actual_hours 
    } = req.body;
    
    const card = await Card.findByPk(req.params.id, {
      include: [{ model: Column, as: 'column' }]
    });

    if (!card) {
      return res.status(404).json({ error: 'Card not found' });
    }

    const oldData = {
      title: card.title,
      description: card.description,
      assignee: card.assignee,
      labels: card.labels,
      due_date: card.due_date,
      priority: card.priority,
      estimated_hours: card.estimated_hours,
      actual_hours: card.actual_hours
    };

    await card.update({
      title: title || card.title,
      description: description !== undefined ? description : card.description,
      assignee: assignee !== undefined ? assignee : card.assignee,
      labels: labels !== undefined ? labels : card.labels,
      due_date: due_date !== undefined ? due_date : card.due_date,
      priority: priority || card.priority,
      estimated_hours: estimated_hours !== undefined ? estimated_hours : card.estimated_hours,
      actual_hours: actual_hours !== undefined ? actual_hours : card.actual_hours
    });

    // Log the update
    await AuditLog.create({
      event_type: 'card_updated',
      entity_type: 'card',
      entity_id: card.id,
      user_id: req.body.user_id,
      board_id: card.column.board_id,
      payload: { oldData, newData: req.body }
    });

    const updatedCard = await Card.findByPk(card.id, {
      include: [
        { model: User, as: 'assigneeUser', attributes: ['id', 'name', 'email'] },
        { model: Column, as: 'column' }
      ]
    });

    res.json(updatedCard);
  } catch (error) {
    console.error('Error updating card:', error);
    res.status(500).json({ error: 'Failed to update card' });
  }
});

// Move card between columns
router.put('/:id/move', async (req, res) => {
  try {
    const { column_id, order, user_id } = req.body;
    const card = await Card.findByPk(req.params.id, {
      include: [{ model: Column, as: 'column' }]
    });

    if (!card) {
      return res.status(404).json({ error: 'Card not found' });
    }

    const oldColumnId = card.column_id;
    const oldOrder = card.order;

    // Update card position
    await card.update({
      column_id,
      order: order !== undefined ? order : 0
    });

    // Log the move
    await AuditLog.create({
      event_type: 'card_moved',
      entity_type: 'card',
      entity_id: card.id,
      user_id: user_id,
      board_id: card.column.board_id,
      payload: { 
        oldColumnId, 
        newColumnId: column_id, 
        oldOrder, 
        newOrder: order 
      }
    });

    const movedCard = await Card.findByPk(card.id, {
      include: [
        { model: User, as: 'assigneeUser', attributes: ['id', 'name', 'email'] },
        { model: Column, as: 'column' }
      ]
    });

    res.json(movedCard);
  } catch (error) {
    console.error('Error moving card:', error);
    res.status(500).json({ error: 'Failed to move card' });
  }
});

// Delete card
router.delete('/:id', async (req, res) => {
  try {
    const card = await Card.findByPk(req.params.id, {
      include: [{ model: Column, as: 'column' }]
    });

    if (!card) {
      return res.status(404).json({ error: 'Card not found' });
    }

    // Log the deletion
    await AuditLog.create({
      event_type: 'card_deleted',
      entity_type: 'card',
      entity_id: card.id,
      user_id: req.body.user_id,
      board_id: card.column.board_id,
      payload: { title: card.title, column_id: card.column_id }
    });

    await card.destroy();
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting card:', error);
    res.status(500).json({ error: 'Failed to delete card' });
  }
});

module.exports = router;
