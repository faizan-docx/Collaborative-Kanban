# Kanban Collaborative Platform

A real-time collaborative Kanban board application built with React, Node.js, and WebSockets.

## Features

- 🎯 **Real-time Collaboration**: Multiple users can work on the same board simultaneously
- 📋 **Drag & Drop**: Intuitive card and column management with react-beautiful-dnd
- 👥 **Presence Indicators**: See who's online and working on the board
- 🔔 **Live Updates**: Changes sync instantly across all connected clients
- 📱 **Responsive Design**: Works seamlessly on desktop and mobile devices
- 🎨 **Modern UI**: Built with TailwindCSS for a clean, professional look
- 🔒 **User Management**: Simple user authentication and board ownership
- 📊 **Audit Logging**: Track all changes and user activities
- 🚀 **Easy Deployment**: Single Dockerfile for simple deployment

## Tech Stack

### Frontend
- **React 18** with Vite for fast development
- **TailwindCSS** for styling
- **react-beautiful-dnd** for drag and drop functionality
- **Socket.IO Client** for real-time communication
- **React Router** for navigation
- **Lucide React** for icons

### Backend
- **Node.js** with Express.js
- **Socket.IO** for WebSocket communication
- **Sequelize ORM** with PostgreSQL (Supabase)
- **Redis** (Upstash) for presence tracking and caching
- **SendGrid** for email notifications

### Database
- **PostgreSQL** (via Supabase)
- **Redis** (via Upstash) for real-time features

## Quick Start

### Prerequisites
- Node.js 18+ 
- PostgreSQL database (Supabase recommended)
- Redis instance (Upstash recommended)
- SendGrid account (optional)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd kanban-collaborative-platform
   ```

2. **Install dependencies**
   ```bash
   npm run install:all
   ```

3. **Set up environment variables**
   ```bash
   cp server/env.example server/.env
   ```
   
   Edit `server/.env` with your configuration:
   ```env
   # Database Configuration (Supabase)
   DB_URL=postgresql://user:password@host:port/database
   
   # Redis Configuration (Upstash)
   REDIS_URL=your-upstash-redis-url
   REDIS_PASSWORD=your-redis-password
   
   # SendGrid Configuration (Optional)
   SENDGRID_API_KEY=your-sendgrid-api-key
   FROM_EMAIL=noreply@yourdomain.com
   
   # Application Configuration
   NODE_ENV=development
   PORT=3000
   CLIENT_URL=http://localhost:5173
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

   This will start:
   - Backend server on http://localhost:3000
   - Frontend development server on http://localhost:5173

## API Endpoints

### Boards
- `GET /api/boards` - Get all boards
- `GET /api/boards/:id` - Get board by ID
- `POST /api/boards` - Create new board
- `PUT /api/boards/:id` - Update board
- `DELETE /api/boards/:id` - Delete board

### Columns
- `GET /api/columns/board/:boardId` - Get columns for a board
- `POST /api/columns` - Create new column
- `PUT /api/columns/:id` - Update column
- `PUT /api/columns/:id/reorder` - Reorder column
- `DELETE /api/columns/:id` - Delete column

### Cards
- `GET /api/cards/column/:columnId` - Get cards for a column
- `POST /api/cards` - Create new card
- `PUT /api/cards/:id` - Update card
- `PUT /api/cards/:id/move` - Move card between columns
- `DELETE /api/cards/:id` - Delete card

### Users
- `GET /api/users` - Get all users
- `POST /api/users` - Create new user
- `PUT /api/users/:id` - Update user
- `PUT /api/users/:id/status` - Update user online status

## WebSocket Events

### Client to Server
- `join_board` - Join a board room
- `leave_board` - Leave a board room
- `card_moved` - Move a card
- `card_updated` - Update a card
- `column_updated` - Update a column
- `typing_start` - Start typing indicator
- `typing_stop` - Stop typing indicator

### Server to Client
- `board_data` - Board data update
- `online_users` - Online users list
- `user_joined` - User joined notification
- `user_left` - User left notification
- `card_moved` - Card moved notification
- `card_updated` - Card updated notification
- `column_updated` - Column updated notification
- `user_typing` - User typing indicator
- `user_stopped_typing` - User stopped typing

## Deployment

### Using Docker

1. **Build the Docker image**
   ```bash
   docker build -t kanban-app .
   ```

2. **Run the container**
   ```bash
   docker run -p 3000:3000 \
     -e DB_URL=your-database-url \
     -e REDIS_URL=your-redis-url \
     -e REDIS_PASSWORD=your-redis-password \
     kanban-app
   ```

### Deploy to Render.com

1. **Connect your repository** to Render
2. **Create a new Web Service**
3. **Set the following environment variables**:
   - `DB_URL`
   - `REDIS_URL`
   - `REDIS_PASSWORD`
   - `SENDGRID_API_KEY` (optional)
   - `FROM_EMAIL` (optional)
4. **Deploy**

The application will be available at your Render URL.

## Database Schema

### Users
- `id` (UUID, Primary Key)
- `name` (String)
- `email` (String, Unique)
- `online_status` (Boolean)
- `last_seen` (DateTime)

### Boards
- `id` (UUID, Primary Key)
- `title` (String)
- `description` (Text)
- `owner_id` (UUID, Foreign Key)
- `is_public` (Boolean)
- `settings` (JSONB)

### Columns
- `id` (UUID, Primary Key)
- `title` (String)
- `order` (Integer)
- `board_id` (UUID, Foreign Key)
- `color` (String)
- `max_cards` (Integer)

### Cards
- `id` (UUID, Primary Key)
- `title` (String)
- `description` (Text)
- `assignee` (UUID, Foreign Key)
- `labels` (JSONB)
- `due_date` (DateTime)
- `column_id` (UUID, Foreign Key)
- `order` (Integer)
- `priority` (Enum)
- `estimated_hours` (Decimal)
- `actual_hours` (Decimal)

### Audit Logs
- `id` (UUID, Primary Key)
- `event_type` (Enum)
- `entity_type` (Enum)
- `entity_id` (UUID)
- `user_id` (UUID, Foreign Key)
- `payload` (JSONB)
- `board_id` (UUID, Foreign Key)

## Development

### Project Structure
```
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── contexts/       # React contexts
│   │   ├── pages/          # Page components
│   │   ├── services/       # API services
│   │   └── ...
│   └── package.json
├── server/                 # Node.js backend
│   ├── config/            # Configuration files
│   ├── models/            # Sequelize models
│   ├── routes/            # Express routes
│   ├── services/          # Business logic
│   ├── socket/            # Socket.IO handlers
│   └── package.json
├── Dockerfile             # Docker configuration
└── package.json           # Root package.json
```

### Available Scripts

- `npm run dev` - Start development servers
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run install:all` - Install all dependencies

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Support

For support, please open an issue in the GitHub repository.
