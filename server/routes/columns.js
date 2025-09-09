const express = require('express');
const { Column, Card, Board, AuditLog } = require('../models');
const router = express.Router();

// Get all columns for a board
router.get('/board/:boardId', async (req, res) => {
  try {
    const columns = await Column.findAll({
      where: { board_id: req.params.boardId },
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
    });

    res.json(columns);
  } catch (error) {
    console.error('Error fetching columns:', error);
    res.status(500).json({ error: 'Failed to fetch columns' });
  }
});

// Get column by ID
router.get('/:id', async (req, res) => {
  try {
    const column = await Column.findByPk(req.params.id, {
      include: [
        { model: Board, as: 'board' },
        {
          model: Card,
          as: 'cards',
          include: [
            { model: User, as: 'assigneeUser', attributes: ['id', 'name', 'email'] }
          ],
          order: [['order', 'ASC']]
        }
      ]
    });

    if (!column) {
      return res.status(404).json({ error: 'Column not found' });
    }

    res.json(column);
  } catch (error) {
    console.error('Error fetching column:', error);
    res.status(500).json({ error: 'Failed to fetch column' });
  }
});

// Create new column
router.post('/', async (req, res) => {
  try {
    const { title, board_id, color = '#3B82F6', max_cards } = req.body;

    if (!title || !board_id) {
      return res.status(400).json({ error: 'Title and board_id are required' });
    }

    // Get the highest order for this board
    const lastColumn = await Column.findOne({
      where: { board_id },
      order: [['order', 'DESC']]
    });

    const order = lastColumn ? lastColumn.order + 1 : 0;

    const column = await Column.create({
      title,
      board_id,
      order,
      color,
      max_cards
    });

    // Log the creation
    await AuditLog.create({
      event_type: 'column_created',
      entity_type: 'column',
      entity_id: column.id,
      user_id: req.body.user_id,
      board_id: board_id,
      payload: { title, order, color, max_cards }
    });

    const createdColumn = await Column.findByPk(column.id, {
      include: [
        { model: Board, as: 'board' },
        { model: Card, as: 'cards' }
      ]
    });

    res.status(201).json(createdColumn);
  } catch (error) {
    console.error('Error creating column:', error);
    res.status(500).json({ error: 'Failed to create column' });
  }
});

// Update column
router.put('/:id', async (req, res) => {
  try {
    const { title, color, max_cards } = req.body;
    const column = await Column.findByPk(req.params.id);

    if (!column) {
      return res.status(404).json({ error: 'Column not found' });
    }

    const oldData = {
      title: column.title,
      color: column.color,
      max_cards: column.max_cards
    };

    await column.update({
      title: title || column.title,
      color: color || column.color,
      max_cards: max_cards !== undefined ? max_cards : column.max_cards
    });

    // Log the update
    await AuditLog.create({
      event_type: 'column_updated',
      entity_type: 'column',
      entity_id: column.id,
      user_id: req.body.user_id,
      board_id: column.board_id,
      payload: { oldData, newData: req.body }
    });

    res.json(column);
  } catch (error) {
    console.error('Error updating column:', error);
    res.status(500).json({ error: 'Failed to update column' });
  }
});

// Update column order
router.put('/:id/reorder', async (req, res) => {
  try {
    const { order } = req.body;
    const column = await Column.findByPk(req.params.id);

    if (!column) {
      return res.status(404).json({ error: 'Column not found' });
    }

    await column.update({ order });

    // Log the reorder
    await AuditLog.create({
      event_type: 'column_updated',
      entity_type: 'column',
      entity_id: column.id,
      user_id: req.body.user_id,
      board_id: column.board_id,
      payload: { action: 'reorder', oldOrder: column.order, newOrder: order }
    });

    res.json(column);
  } catch (error) {
    console.error('Error reordering column:', error);
    res.status(500).json({ error: 'Failed to reorder column' });
  }
});

// Delete column
router.delete('/:id', async (req, res) => {
  try {
    const column = await Column.findByPk(req.params.id);

    if (!column) {
      return res.status(404).json({ error: 'Column not found' });
    }

    // Move all cards to the first column or delete them
    const firstColumn = await Column.findOne({
      where: { board_id: column.board_id },
      order: [['order', 'ASC']]
    });

    if (firstColumn && firstColumn.id !== column.id) {
      await Card.update(
        { column_id: firstColumn.id },
        { where: { column_id: column.id } }
      );
    } else {
      await Card.destroy({ where: { column_id: column.id } });
    }

    // Log the deletion
    await AuditLog.create({
      event_type: 'column_deleted',
      entity_type: 'column',
      entity_id: column.id,
      user_id: req.body.user_id,
      board_id: column.board_id,
      payload: { title: column.title }
    });

    await column.destroy();
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting column:', error);
    res.status(500).json({ error: 'Failed to delete column' });
  }
});

module.exports = router;
