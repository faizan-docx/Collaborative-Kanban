import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { DragDropContext, Droppable } from 'react-beautiful-dnd'
import { useUser } from '../contexts/UserContext'
import { useSocket } from '../contexts/SocketContext'
import { boardsApi, cardsApi } from '../services/api'
import Column from '../components/Column'
import PresenceIndicator from '../components/PresenceIndicator'
import { ArrowLeft, Plus, Settings, Users } from 'lucide-react'
import toast from 'react-hot-toast'

const BoardView = () => {
  const { boardId } = useParams()
  const navigate = useNavigate()
  const [board, setBoard] = useState(null)
  const [columns, setColumns] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAddColumn, setShowAddColumn] = useState(false)
  const [newColumnTitle, setNewColumnTitle] = useState('')
  const { user } = useUser()
  const { socket, joinBoard, leaveBoard, moveCard, onlineUsers } = useSocket()

  useEffect(() => {
    if (boardId) {
      loadBoard()
      joinBoard(boardId)
    }

    return () => {
      if (boardId) {
        leaveBoard(boardId)
      }
    }
  }, [boardId])

  useEffect(() => {
    if (!socket) return

    const handleBoardData = (boardData) => {
      setBoard(boardData)
      setColumns(boardData.columns || [])
    }

    const handleCardMoved = (data) => {
      // Update local state optimistically
      setColumns(prevColumns => {
        const newColumns = [...prevColumns]
        
        // Find source and destination columns
        const sourceColumn = newColumns.find(col => col.id === data.sourceColumnId)
        const destColumn = newColumns.find(col => col.id === data.destinationColumnId)
        
        if (sourceColumn && destColumn) {
          // Remove card from source column
          const card = sourceColumn.cards.find(c => c.id === data.cardId)
          if (card) {
            sourceColumn.cards = sourceColumn.cards.filter(c => c.id !== data.cardId)
            
            // Add card to destination column
            destColumn.cards.push(card)
            
            // Update order
            destColumn.cards.forEach((c, index) => {
              c.order = index
            })
            sourceColumn.cards.forEach((c, index) => {
              c.order = index
            })
          }
        }
        
        return newColumns
      })
    }

    const handleCardUpdated = (data) => {
      setColumns(prevColumns => {
        return prevColumns.map(column => ({
          ...column,
          cards: column.cards.map(card => 
            card.id === data.cardId ? { ...card, ...data.updates } : card
          )
        }))
      })
    }

    const handleColumnUpdated = (data) => {
      setColumns(prevColumns => {
        return prevColumns.map(column => 
          column.id === data.columnId ? { ...column, ...data.updates } : column
        )
      })
    }

    socket.on('board_data', handleBoardData)
    socket.on('card_moved', handleCardMoved)
    socket.on('card_updated', handleCardUpdated)
    socket.on('column_updated', handleColumnUpdated)

    return () => {
      socket.off('board_data', handleBoardData)
      socket.off('card_moved', handleCardMoved)
      socket.off('card_updated', handleCardUpdated)
      socket.off('column_updated', handleColumnUpdated)
    }
  }, [socket])

  const loadBoard = async () => {
    try {
      setLoading(true)
      const response = await boardsApi.getById(boardId)
      setBoard(response.data)
      setColumns(response.data.columns || [])
    } catch (error) {
      console.error('Error loading board:', error)
      toast.error('Failed to load board')
      navigate('/')
    } finally {
      setLoading(false)
    }
  }

  const handleDragEnd = async (result) => {
    const { destination, source, draggableId } = result

    if (!destination) return

    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    ) {
      return
    }

    // Update local state optimistically
    setColumns(prevColumns => {
      const newColumns = [...prevColumns]
      const sourceColumn = newColumns.find(col => col.id === source.droppableId)
      const destColumn = newColumns.find(col => col.id === destination.droppableId)

      if (sourceColumn && destColumn) {
        const card = sourceColumn.cards.find(c => c.id === draggableId)
        
        if (card) {
          // Remove from source
          sourceColumn.cards = sourceColumn.cards.filter(c => c.id !== draggableId)
          
          // Add to destination
          destColumn.cards.splice(destination.index, 0, card)
          
          // Update orders
          sourceColumn.cards.forEach((c, index) => {
            c.order = index
          })
          destColumn.cards.forEach((c, index) => {
            c.order = index
          })
        }
      }

      return newColumns
    })

    // Send to server
    moveCard(
      draggableId,
      source.droppableId,
      destination.droppableId,
      source.index,
      destination.index
    )
  }

  const handleAddColumn = async (e) => {
    e.preventDefault()
    if (!newColumnTitle.trim()) return

    try {
      const response = await cardsApi.create({
        title: newColumnTitle,
        board_id: boardId,
        user_id: user.id
      })

      setColumns(prev => [...prev, response.data])
      setNewColumnTitle('')
      setShowAddColumn(false)
      toast.success('Column created successfully!')
    } catch (error) {
      console.error('Error creating column:', error)
      toast.error('Failed to create column')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="spinner"></div>
      </div>
    )
  }

  if (!board) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Board not found</h2>
        <button
          onClick={() => navigate('/')}
          className="btn btn-primary"
        >
          Back to Boards
        </button>
      </div>
    )
  }

  return (
    <div className="h-full">
      {/* Board Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/')}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="h-5 w-5 text-gray-600" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{board.title}</h1>
              {board.description && (
                <p className="text-gray-600 mt-1">{board.description}</p>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {/* Online Users */}
            <div className="flex items-center space-x-2">
              <Users className="h-5 w-5 text-gray-500" />
              <span className="text-sm text-gray-600">{onlineUsers.length} online</span>
            </div>

            {/* Presence Indicator */}
            <PresenceIndicator users={onlineUsers} />

            {/* Settings */}
            <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
              <Settings className="h-5 w-5 text-gray-600" />
            </button>
          </div>
        </div>
      </div>

      {/* Board Content */}
      <div className="flex-1 overflow-x-auto">
        <DragDropContext onDragEnd={handleDragEnd}>
          <div className="flex space-x-6 p-6 min-h-full">
            {columns.map((column, index) => (
              <Column
                key={column.id}
                column={column}
                index={index}
                boardId={boardId}
              />
            ))}

            {/* Add Column Button */}
            <div className="flex-shrink-0 w-72">
              {showAddColumn ? (
                <div className="bg-gray-100 rounded-lg p-4">
                  <form onSubmit={handleAddColumn}>
                    <input
                      type="text"
                      value={newColumnTitle}
                      onChange={(e) => setNewColumnTitle(e.target.value)}
                      className="input mb-3"
                      placeholder="Column title"
                      autoFocus
                    />
                    <div className="flex space-x-2">
                      <button type="submit" className="btn btn-primary btn-sm">
                        Add
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddColumn(false)
                          setNewColumnTitle('')
                        }}
                        className="btn btn-secondary btn-sm"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <button
                  onClick={() => setShowAddColumn(true)}
                  className="w-full h-12 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center text-gray-500 hover:border-gray-400 hover:text-gray-600 transition-colors"
                >
                  <Plus className="h-5 w-5 mr-2" />
                  Add Column
                </button>
              )}
            </div>
          </div>
        </DragDropContext>
      </div>
    </div>
  )
}

export default BoardView
