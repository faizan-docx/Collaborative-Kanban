import { useState } from 'react'
import { Draggable } from 'react-beautiful-dnd'
import { useSocket } from '../contexts/SocketContext'
import { cardsApi } from '../services/api'
import { 
  Calendar, 
  User, 
  MoreVertical, 
  Edit2, 
  Trash2, 
  Flag,
  Clock
} from 'lucide-react'
import toast from 'react-hot-toast'

const CardItem = ({ card, index, columnId }) => {
  const [showMenu, setShowMenu] = useState(false)
  const [editing, setEditing] = useState(false)
  const [editTitle, setEditTitle] = useState(card.title)
  const [editDescription, setEditDescription] = useState(card.description || '')
  const { updateCard, startTyping, stopTyping } = useSocket()

  const handleEditCard = async (e) => {
    e.preventDefault()
    if (!editTitle.trim()) return

    try {
      const updates = {
        title: editTitle,
        description: editDescription,
        user_id: 'demo-user-1'
      }

      await cardsApi.update(card.id, updates)
      updateCard(card.id, updates)
      
      setEditing(false)
      toast.success('Card updated successfully!')
    } catch (error) {
      console.error('Error updating card:', error)
      toast.error('Failed to update card')
    }
  }

  const handleDeleteCard = async () => {
    if (!window.confirm('Are you sure you want to delete this card?')) {
      return
    }

    try {
      await cardsApi.delete(card.id)
      toast.success('Card deleted successfully!')
    } catch (error) {
      console.error('Error deleting card:', error)
      toast.error('Failed to delete card')
    }
  }

  const handlePriorityChange = async (priority) => {
    try {
      const updates = { priority, user_id: 'demo-user-1' }
      await cardsApi.update(card.id, updates)
      updateCard(card.id, updates)
      toast.success('Priority updated!')
    } catch (error) {
      console.error('Error updating priority:', error)
      toast.error('Failed to update priority')
    }
  }

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'low': return 'text-green-600 bg-green-100'
      case 'medium': return 'text-yellow-600 bg-yellow-100'
      case 'high': return 'text-orange-600 bg-orange-100'
      case 'urgent': return 'text-red-600 bg-red-100'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  const getPriorityIcon = (priority) => {
    switch (priority) {
      case 'low': return '🟢'
      case 'medium': return '🟡'
      case 'high': return '🟠'
      case 'urgent': return '🔴'
      default: return '⚪'
    }
  }

  const isOverdue = card.due_date && new Date(card.due_date) < new Date()
  const isDueSoon = card.due_date && 
    new Date(card.due_date) <= new Date(Date.now() + 24 * 60 * 60 * 1000) &&
    !isOverdue

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    })
  }

  return (
    <Draggable draggableId={card.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          className={`card-item p-3 mb-3 cursor-pointer transition-all duration-200 ${
            snapshot.isDragging ? 'dragging shadow-lg' : 'hover:shadow-md'
          } ${isOverdue ? 'due-overdue' : isDueSoon ? 'due-soon' : ''} priority-${card.priority}`}
        >
          {/* Card Header */}
          <div className="flex items-start justify-between mb-2">
            {editing ? (
              <form onSubmit={handleEditCard} className="flex-1">
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="input text-sm font-medium mb-2"
                  autoFocus
                />
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="textarea text-sm"
                  rows="2"
                  placeholder="Add description..."
                />
                <div className="flex space-x-2 mt-2">
                  <button type="submit" className="btn btn-primary btn-sm">
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="btn btn-secondary btn-sm"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="flex-1">
                  <h4 className="font-medium text-gray-900 text-sm leading-tight">
                    {card.title}
                  </h4>
                  {card.description && (
                    <p className="text-gray-600 text-xs mt-1 line-clamp-2">
                      {card.description}
                    </p>
                  )}
                </div>

                <div className="relative ml-2">
                  <button
                    onClick={() => setShowMenu(!showMenu)}
                    className="p-1 hover:bg-gray-100 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <MoreVertical className="h-4 w-4 text-gray-500" />
                  </button>

                  {showMenu && (
                    <div className="absolute right-0 top-8 w-40 bg-white rounded-md shadow-lg py-1 z-10 border border-gray-200">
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
                      <div className="border-t border-gray-100">
                        <div className="px-3 py-1 text-xs font-medium text-gray-500 uppercase tracking-wide">
                          Priority
                        </div>
                        {['low', 'medium', 'high', 'urgent'].map(priority => (
                          <button
                            key={priority}
                            onClick={() => {
                              handlePriorityChange(priority)
                              setShowMenu(false)
                            }}
                            className="flex items-center w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 capitalize"
                          >
                            <span className="mr-2">{getPriorityIcon(priority)}</span>
                            {priority}
                          </button>
                        ))}
                      </div>
                      <div className="border-t border-gray-100">
                        <button
                          onClick={() => {
                            handleDeleteCard()
                            setShowMenu(false)
                          }}
                          className="flex items-center w-full px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Card Labels */}
          {card.labels && card.labels.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-2">
              {card.labels.map((label, index) => (
                <span
                  key={index}
                  className={`label label-${label.color || 'blue'} text-xs`}
                >
                  {label.name}
                </span>
              ))}
            </div>
          )}

          {/* Card Footer */}
          <div className="flex items-center justify-between text-xs text-gray-500">
            <div className="flex items-center space-x-2">
              {/* Priority */}
              {card.priority && card.priority !== 'medium' && (
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(card.priority)}`}>
                  {getPriorityIcon(card.priority)} {card.priority}
                </span>
              )}

              {/* Due Date */}
              {card.due_date && (
                <div className={`flex items-center space-x-1 ${
                  isOverdue ? 'text-red-600' : isDueSoon ? 'text-yellow-600' : 'text-gray-500'
                }`}>
                  <Calendar className="h-3 w-3" />
                  <span>{formatDate(card.due_date)}</span>
                </div>
              )}

              {/* Estimated Hours */}
              {card.estimated_hours && (
                <div className="flex items-center space-x-1">
                  <Clock className="h-3 w-3" />
                  <span>{card.estimated_hours}h</span>
                </div>
              )}
            </div>

            {/* Assignee */}
            {card.assigneeUser && (
              <div className="flex items-center space-x-1">
                <User className="h-3 w-3" />
                <span className="truncate max-w-20">
                  {card.assigneeUser.name}
                </span>
              </div>
            )}
          </div>

          {/* Click outside to close menu */}
          {showMenu && (
            <div
              className="fixed inset-0 z-0"
              onClick={() => setShowMenu(false)}
            />
          )}
        </div>
      )}
    </Draggable>
  )
}

export default CardItem
