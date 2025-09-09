import { Routes, Route } from 'react-router-dom'
import { SocketProvider } from './contexts/SocketContext'
import { UserProvider } from './contexts/UserContext'
import Navbar from './components/Navbar'
import BoardList from './pages/BoardList'
import BoardView from './pages/BoardView'
import './App.css'

function App() {
  return (
    <UserProvider>
      <SocketProvider>
        <div className="min-h-screen bg-gray-50">
          <Navbar />
          <main className="container mx-auto px-4 py-8">
            <Routes>
              <Route path="/" element={<BoardList />} />
              <Route path="/board/:boardId" element={<BoardView />} />
            </Routes>
          </main>
        </div>
      </SocketProvider>
    </UserProvider>
  )
}

export default App
