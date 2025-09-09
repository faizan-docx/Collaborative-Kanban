import { useState, useEffect } from 'react'
import { Users, Circle } from 'lucide-react'

const PresenceIndicator = ({ users = [] }) => {
  const [showUserList, setShowUserList] = useState(false)

  const getInitials = (name) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  const getRandomColor = (name) => {
    const colors = [
      'bg-red-500',
      'bg-blue-500',
      'bg-green-500',
      'bg-yellow-500',
      'bg-purple-500',
      'bg-pink-500',
      'bg-indigo-500',
      'bg-teal-500'
    ]
    
    let hash = 0
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash)
    }
    
    return colors[Math.abs(hash) % colors.length]
  }

  if (users.length === 0) {
    return null
  }

  return (
    <div className="relative">
      <button
        onClick={() => setShowUserList(!showUserList)}
        className="flex items-center space-x-2 p-2 hover:bg-gray-100 rounded-lg transition-colors"
      >
        <div className="flex -space-x-2">
          {users.slice(0, 3).map((user, index) => (
            <div
              key={user.id}
              className={`w-8 h-8 rounded-full ${getRandomColor(user.name)} flex items-center justify-center text-white text-xs font-medium border-2 border-white presence-indicator`}
              title={user.name}
            >
              {getInitials(user.name)}
            </div>
          ))}
          {users.length > 3 && (
            <div className="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center text-gray-600 text-xs font-medium border-2 border-white">
              +{users.length - 3}
            </div>
          )}
        </div>
        <Users className="h-4 w-4 text-gray-500" />
      </button>

      {showUserList && (
        <div className="absolute right-0 top-12 w-64 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
          <div className="px-4 py-2 border-b border-gray-100">
            <h3 className="text-sm font-medium text-gray-900">
              Online Users ({users.length})
            </h3>
          </div>
          
          <div className="max-h-64 overflow-y-auto">
            {users.map((user) => (
              <div
                key={user.id}
                className="flex items-center space-x-3 px-4 py-2 hover:bg-gray-50"
              >
                <div className="relative">
                  <div
                    className={`w-8 h-8 rounded-full ${getRandomColor(user.name)} flex items-center justify-center text-white text-xs font-medium`}
                  >
                    {getInitials(user.name)}
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 border-2 border-white rounded-full">
                    <Circle className="h-2 w-2 text-green-500 fill-current" />
                  </div>
                </div>
                
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {user.name}
                  </p>
                  <p className="text-xs text-gray-500 truncate">
                    {user.email}
                  </p>
                </div>
                
                <div className="text-xs text-gray-400">
                  {user.joinedAt && new Date(user.joinedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Click outside to close */}
      {showUserList && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setShowUserList(false)}
        />
      )}
    </div>
  )
}

export default PresenceIndicator
