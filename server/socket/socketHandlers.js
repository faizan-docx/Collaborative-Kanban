const { User, Board, Column, Card } = require('../models');
const notificationService = require('../services/notificationService');

const socketHandlers = (io, socket, redisClient) => {
  let currentUser = null;
  let currentBoard = null;

  // Join board room
  socket.on('join_board', async (data) => {
    try {
      const { boardId, userId } = data;
      
      if (!boardId || !userId) {
        socket.emit('error', { message: 'Board ID and User ID are required' });
        return;
      }

      // Verify user exists
      const user = await User.findByPk(userId);
      if (!user) {
        socket.emit('error', { message: 'User not found' });
        return;
      }

      // Verify board exists
      const board = await Board.findByPk(boardId);
      if (!board) {
        socket.emit('error', { message: 'Board not found' });
        return;
      }

      currentUser = user;
      currentBoard = board;

      // Leave previous board room if any
      socket.leaveAll();

      // Join the board room
      socket.join(`board_${boardId}`);

      // Update user online status
      await user.update({ 
        online_status: true, 
        last_seen: new Date() 
      });

      // Add user to Redis presence
      await redisClient.hSet(`board:${boardId}:users`, userId, JSON.stringify({
        id: userId,
        name: user.name,
        email: user.email,
        joinedAt: new Date().toISOString(),
        socketId: socket.id
      }));

      // Set expiration for presence data (24 hours)
      await redisClient.expire(`board:${boardId}:users`, 86400);

      // Get current users in board
      const usersInBoard = await redisClient.hGetAll(`board:${boardId}:users`);
      const onlineUsers = Object.values(usersInBoard).map(userData => JSON.parse(userData));

      // Notify others in the board
      socket.to(`board_${boardId}`).emit('user_joined', {
        user: {
          id: user.id,
          name: user.name,
          email: user.email
        },
        onlineUsers
      });

      // Send current board state to the user
      const boardData = await Board.findByPk(boardId, {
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

      socket.emit('board_data', boardData);
      socket.emit('online_users', onlineUsers);

    } catch (error) {
      console.error('Error joining board:', error);
      socket.emit('error', { message: 'Failed to join board' });
    }
  });

  // Leave board room
  socket.on('leave_board', async (data) => {
    try {
      if (currentBoard && currentUser) {
        const { boardId } = data;
        
        // Remove user from Redis presence
        await redisClient.hDel(`board:${boardId}:users`, currentUser.id);

        // Get updated users in board
        const usersInBoard = await redisClient.hGetAll(`board:${boardId}:users`);
        const onlineUsers = Object.values(usersInBoard).map(userData => JSON.parse(userData));

        // Notify others in the board
        socket.to(`board_${boardId}`).emit('user_left', {
          user: {
            id: currentUser.id,
            name: currentUser.name,
            email: currentUser.email
          },
          onlineUsers
        });

        // Leave the room
        socket.leave(`board_${boardId}`);
        
        currentUser = null;
        currentBoard = null;
      }
    } catch (error) {
      console.error('Error leaving board:', error);
    }
  });

  // Handle card movement
  socket.on('card_moved', async (data) => {
    try {
      const { cardId, sourceColumnId, destinationColumnId, sourceIndex, destinationIndex } = data;

      if (!currentBoard || !currentUser) {
        socket.emit('error', { message: 'Must be in a board to move cards' });
        return;
      }

      // Get the card
      const card = await Card.findByPk(cardId, {
        include: [{ model: Column, as: 'column' }]
      });

      if (!card) {
        socket.emit('error', { message: 'Card not found' });
        return;
      }

      // Update card position
      await card.update({
        column_id: destinationColumnId,
        order: destinationIndex
      });

      // Reorder cards in source column
      const sourceCards = await Card.findAll({
        where: { column_id: sourceColumnId },
        order: [['order', 'ASC']]
      });

      for (let i = 0; i < sourceCards.length; i++) {
        if (sourceCards[i].id !== cardId) {
          await sourceCards[i].update({ order: i });
        }
      }

      // Reorder cards in destination column
      const destCards = await Card.findAll({
        where: { column_id: destinationColumnId },
        order: [['order', 'ASC']]
      });

      for (let i = 0; i < destCards.length; i++) {
        if (destCards[i].id !== cardId) {
          await destCards[i].update({ order: i });
        }
      }

      // Broadcast to all users in the board
      io.to(`board_${currentBoard.id}`).emit('card_moved', {
        cardId,
        sourceColumnId,
        destinationColumnId,
        sourceIndex,
        destinationIndex,
        movedBy: {
          id: currentUser.id,
          name: currentUser.name
        }
      });

    } catch (error) {
      console.error('Error moving card:', error);
      socket.emit('error', { message: 'Failed to move card' });
    }
  });

  // Handle card updates
  socket.on('card_updated', async (data) => {
    try {
      const { cardId, updates } = data;

      if (!currentBoard || !currentUser) {
        socket.emit('error', { message: 'Must be in a board to update cards' });
        return;
      }

      const card = await Card.findByPk(cardId);
      if (!card) {
        socket.emit('error', { message: 'Card not found' });
        return;
      }

      await card.update(updates);

      // Broadcast to all users in the board
      io.to(`board_${currentBoard.id}`).emit('card_updated', {
        cardId,
        updates,
        updatedBy: {
          id: currentUser.id,
          name: currentUser.name
        }
      });

    } catch (error) {
      console.error('Error updating card:', error);
      socket.emit('error', { message: 'Failed to update card' });
    }
  });

  // Handle column updates
  socket.on('column_updated', async (data) => {
    try {
      const { columnId, updates } = data;

      if (!currentBoard || !currentUser) {
        socket.emit('error', { message: 'Must be in a board to update columns' });
        return;
      }

      const column = await Column.findByPk(columnId);
      if (!column) {
        socket.emit('error', { message: 'Column not found' });
        return;
      }

      await column.update(updates);

      // Broadcast to all users in the board
      io.to(`board_${currentBoard.id}`).emit('column_updated', {
        columnId,
        updates,
        updatedBy: {
          id: currentUser.id,
          name: currentUser.name
        }
      });

    } catch (error) {
      console.error('Error updating column:', error);
      socket.emit('error', { message: 'Failed to update column' });
    }
  });

  // Handle typing indicators
  socket.on('typing_start', (data) => {
    if (currentBoard && currentUser) {
      socket.to(`board_${currentBoard.id}`).emit('user_typing', {
        userId: currentUser.id,
        userName: currentUser.name,
        cardId: data.cardId
      });
    }
  });

  socket.on('typing_stop', (data) => {
    if (currentBoard && currentUser) {
      socket.to(`board_${currentBoard.id}`).emit('user_stopped_typing', {
        userId: currentUser.id,
        cardId: data.cardId
      });
    }
  });

  // Handle disconnect
  socket.on('disconnect', async () => {
    try {
      if (currentBoard && currentUser) {
        // Remove user from Redis presence
        await redisClient.hDel(`board:${currentBoard.id}:users`, currentUser.id);

        // Update user offline status
        await currentUser.update({ 
          online_status: false, 
          last_seen: new Date() 
        });

        // Get updated users in board
        const usersInBoard = await redisClient.hGetAll(`board:${currentBoard.id}:users`);
        const onlineUsers = Object.values(usersInBoard).map(userData => JSON.parse(userData));

        // Notify others in the board
        socket.to(`board_${currentBoard.id}`).emit('user_left', {
          user: {
            id: currentUser.id,
            name: currentUser.name,
            email: currentUser.email
          },
          onlineUsers
        });
      }
    } catch (error) {
      console.error('Error handling disconnect:', error);
    }
  });
};

module.exports = socketHandlers;
