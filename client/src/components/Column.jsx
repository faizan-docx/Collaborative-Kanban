import { useState } from 'react'
import { Droppable, Draggable } from 'react-beautiful-dnd'
import CardItem from './CardItem'
import { cardsApi } from '../services/api'
import { Plus, MoreVertical, Edit2, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'

const Column = ({ column, index, boardId }) => {
  const [showAddCard, setShowAddCard] = useState(false)
  const [newCardTitle, setNewCardTitle] = useState('')
  const [showMenu, setShowMenu] = useState(false)
  const [editing, setEditing] = useState(false)
  const [editTitle, setEditTitle] = useState(column.title)

  const handleAddCard = async (e) => {
    e.preventDefault()
    if (!newCardTitle.trim()) return

    try {
      const response = await cardsApi.create({
        title: newCardTitle,
        column_id: column.id,
        user_id: 'demo-user-1' // This should come from context
      })

      // The card will be added via WebSocket
      setNewCardTitle('')
      setShowAddCard(false)
      toast.success('Card created successfully!')
    } catch (error) {
      console.error('Error creating card:', error)
      toast.error('Failed to create card')
    }
  }

  const handleEditColumn = async (e) => {
    e.preventDefault()
    if (!editTitle.trim()) return

    try {
      await cardsApi.update(column.id, {
        title: editTitle,
        user_id: 'demo-user-1'
      })
      
      setEditing(false)
      toast.success('Column updated successfully!')
    } catch (error) {
      console.error('Error updating column:', error)
      toast.error('Failed to update column')
    }
  }

  const handleDeleteColumn = async () => {
    if (!window.confirm('Are you sure you want to delete this column? All cards will be moved to the first column.')) {
      return
    }

    try {
      await cardsApi.delete(column.id)
      toast.success('Column deleted successfully!')
    } catch (error) {
      console.error('Error deleting column:', error)
      toast.error('Failed to delete column')
    }
  }

  const getCardCount = () => column.cards?.length || 0

  return (
    <Draggable draggableId={column.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          className={`flex-shrink-0 w-72 ${snapshot.isDragging ? 'opacity-50' : ''}`}
        >
          <div
            {...provided.dragHandleProps}
            className="bg-white rounded-lg shadow-sm border border-gray-200"
          >
            {/* Column Header */}
            <div className="p-4 border-b border-gray-200">
              <div className="flex items-center justify-between">
                {editing ? (
                  <form onSubmit={handleEditColumn} className="flex-1">
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="input text-sm font-medium"
                      autoFocus
                      onBlur={() => setEditing(false)}
                    />
                  </form>
                ) : (
                  <div className="flex items-center space-x-2 flex-1">
                    <h3 className="font-semibold text-gray-900">{column.title}</h3>
                    <span className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded-full">
                      {getCardCount()}
                    </span>
                  </div>
                )}

                <div className="relative">
                  <button
                    onClick={() => setShowMenu(!showMenu)}
                    className="p-1 hover:bg-gray-100 rounded"
                  >
                    <MoreVertical className="h-4 w-4 text-gray-500" />
                  </button>

                  {showMenu && (
                    <div className="absolute right-0 top-8 w-32 bg-white rounded-md shadow-lg py-1 z-10 border border-gray-200">
                      <button
                        onClick={() => {
                          setEditing(true)
                          setShowMenu(false)
                        }}
                        className="flex items-center w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      >
                        <Edit2 className="h-4 w-4 mr-2" />
                        Edit
                      </button>
                      <button
                        onClick={() => {
                          handleDeleteColumn()
                          setShowMenu(false)
                        }}
                        className="flex items-center w-full px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Cards */}
            <Droppable droppableId={column.id} type="card">
              {(provided, snapshot) => (
                <div
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                  className={`p-4 min-h-96 ${
                    snapshot.isDraggingOver ? 'bg-blue-50' : ''
                  }`}
                >
                  <div className="space-y-3">
                    {column.cards?.map((card, cardIndex) => (
                      <CardItem
                        key={card.id}
                        card={card}
                        index={cardIndex}
                        columnId={column.id}
                      />
                    ))}
                    {provided.placeholder}
                  </div>

                  {/* Add Card Button */}
                  {showAddCard ? (
                    <div className="mt-3">
                      <form onSubmit={handleAddCard}>
                        <textarea
                          value={newCardTitle}
                          onChange={(e) => setNewCardTitle(e.target.value)}
                          className="textarea text-sm mb-2"
                          rows="3"
                          placeholder="Enter card title"
                          autoFocus
                        />
                        <div className="flex space-x-2">
                          <button type="submit" className="btn btn-primary btn-sm">
                            Add Card
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowAddCard(false)
                              setNewCardTitle('')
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
                      onClick={() => setShowAddCard(true)}
                      className="w-full mt-3 p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors flex items-center justify-center"
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Add Card
                    </button>
                  )}
                </div>
              )}
            </Droppable>
          </div>
        </div>
      )}
    </Draggable>
  )
}

export default Column
