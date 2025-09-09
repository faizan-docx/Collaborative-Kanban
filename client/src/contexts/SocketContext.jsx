import { createContext, useContext, useEffect, useState } from 'react'
import { io } from 'socket.io-client'
import { useUser } from './UserContext'
import toast from 'react-hot-toast'

const SocketContext = createContext()

export const useSocket = () => {
  const context = useContext(SocketContext)
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider')
  }
  return context
}

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null)
  const [connected, setConnected] = useState(false)
  const [onlineUsers, setOnlineUsers] = useState([])
  const [typingUsers, setTypingUsers] = useState({})
  const { user } = useUser()

  useEffect(() => {
    if (!user) return

    // Initialize socket connection
    const newSocket = io(import.meta.env.VITE_SERVER_URL || 'http://localhost:3000', {
      transports: ['websocket', 'polling'],
      autoConnect: true
    })

    // Connection events
    newSocket.on('connect', () => {
      console.log('Socket connected:', newSocket.id)
      setConnected(true)
      setSocket(newSocket)
    })

    newSocket.on('disconnect', () => {
      console.log('Socket disconnected')
      setConnected(false)
      setOnlineUsers([])
      setTypingUsers({})
    })

    newSocket.on('connect_error', (error) => {
      console.error('Socket connection error:', error)
      toast.error('Connection failed. Please check your internet connection.')
    })

    // Board events
    newSocket.on('board_data', (boardData) => {
      console.log('Received board data:', boardData)
      // This will be handled by the board component
    })

    newSocket.on('online_users', (users) => {
      console.log('Online users:', users)
      setOnlineUsers(users)
    })

    newSocket.on('user_joined', (data) => {
      console.log('User joined:', data)
      setOnlineUsers(data.onlineUsers)
      if (data.user.id !== user.id) {
        toast.success(`${data.user.name} joined the board`)
      }
    })

    newSocket.on('user_left', (data) => {
      console.log('User left:', data)
      setOnlineUsers(data.onlineUsers)
      if (data.user.id !== user.id) {
        toast(`${data.user.name} left the board`)
      }
    })

    // Card events
    newSocket.on('card_moved', (data) => {
      console.log('Card moved:', data)
      // This will be handled by the board component
    })

    newSocket.on('card_updated', (data) => {
      console.log('Card updated:', data)
      // This will be handled by the board component
    })

    // Column events
    newSocket.on('column_updated', (data) => {
      console.log('Column updated:', data)
      // This will be handled by the board component
    })

    // Typing events
    newSocket.on('user_typing', (data) => {
      console.log('User typing:', data)
      setTypingUsers(prev => ({
        ...prev,
        [data.cardId]: {
          ...prev[data.cardId],
          [data.userId]: {
            name: data.userName,
            timestamp: Date.now()
          }
        }
      }))

      // Remove typing indicator after 3 seconds
      setTimeout(() => {
        setTypingUsers(prev => {
          const newTyping = { ...prev }
          if (newTyping[data.cardId] && newTyping[data.cardId][data.userId]) {
            delete newTyping[data.cardId][data.userId]
            if (Object.keys(newTyping[data.cardId]).length === 0) {
              delete newTyping[data.cardId]
            }
          }
          return newTyping
        })
      }, 3000)
    })

    newSocket.on('user_stopped_typing', (data) => {
      console.log('User stopped typing:', data)
      setTypingUsers(prev => {
        const newTyping = { ...prev }
        if (newTyping[data.cardId] && newTyping[data.cardId][data.userId]) {
          delete newTyping[data.cardId][data.userId]
          if (Object.keys(newTyping[data.cardId]).length === 0) {
            delete newTyping[data.cardId]
          }
        }
        return newTyping
      })
    })

    // Error events
    newSocket.on('error', (error) => {
      console.error('Socket error:', error)
      toast.error(error.message || 'An error occurred')
    })

    setSocket(newSocket)

    // Cleanup on unmount
    return () => {
      newSocket.close()
    }
  }, [user])

  const joinBoard = (boardId) => {
    if (socket && user) {
      socket.emit('join_board', { boardId, userId: user.id })
    }
  }

  const leaveBoard = (boardId) => {
    if (socket) {
      socket.emit('leave_board', { boardId })
    }
  }

  const moveCard = (cardId, sourceColumnId, destinationColumnId, sourceIndex, destinationIndex) => {
    if (socket) {
      socket.emit('card_moved', {
        cardId,
        sourceColumnId,
        destinationColumnId,
        sourceIndex,
        destinationIndex
      })
    }
  }

  const updateCard = (cardId, updates) => {
    if (socket) {
      socket.emit('card_updated', { cardId, updates })
    }
  }

  const updateColumn = (columnId, updates) => {
    if (socket) {
      socket.emit('column_updated', { columnId, updates })
    }
  }

  const startTyping = (cardId) => {
    if (socket) {
      socket.emit('typing_start', { cardId })
    }
  }

  const stopTyping = (cardId) => {
    if (socket) {
      socket.emit('typing_stop', { cardId })
    }
  }

  const value = {
    socket,
    connected,
    onlineUsers,
    typingUsers,
    joinBoard,
    leaveBoard,
    moveCard,
    updateCard,
    updateColumn,
    startTyping,
    stopTyping
  }

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  )
}
