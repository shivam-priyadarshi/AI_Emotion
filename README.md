# AI Mental Health Companion

A full-stack web application that helps users manage their emotional well-being through a private and interactive AI chatbot experience.

## 🎯 Features

- **User Authentication**: Secure sign up, login, and JWT-based sessions
- **AI-Powered Chatbot**: Empathetic mental health support using OpenAI's GPT-4
- **Mood Tracker**: Visual mood tracking with emoji scale and trend analysis
- **Private Journal**: Secure journaling with AI-powered summaries
- **Mindfulness Exercises**: Breathing animations and guided meditations
- **Progress Dashboard**: Comprehensive analytics and insights
- **Dark Mode**: Toggle between light and dark themes
- **Responsive Design**: Works seamlessly on desktop and mobile

## 🚀 Quick Start

### Prerequisites
- Node.js (v16 or higher)
- MongoDB Atlas account
- OpenAI API key

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd ai-mental-health-companion
   ```

2. **Install dependencies**
   ```bash
   npm run install-all
   ```

3. **Environment Setup**
   
   Create `.env` file in the `server` directory:
   ```env
   MONGODB_URI=your_mongodb_atlas_connection_string
   JWT_SECRET=your_jwt_secret_key
   OPENAI_API_KEY=your_openai_api_key
   PORT=5000
   NODE_ENV=development
   ```

4. **Start the development servers**
   ```bash
   npm run dev
   ```

   This will start:
   - Frontend: http://localhost:5173
   - Backend: http://localhost:5000

## 🏗️ Project Structure

```
ai-mental-health-companion/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/         # Page components
│   │   ├── services/      # API services
│   │   ├── hooks/         # Custom React hooks
│   │   ├── context/       # React context providers
│   │   └── utils/         # Utility functions
│   └── public/            # Static assets
├── server/                # Node.js backend
│   ├── routes/            # API routes
│   ├── controllers/       # Route controllers
│   ├── models/           # MongoDB models
│   ├── middleware/       # Custom middleware
│   └── utils/            # Utility functions
└── README.md
```

## 🛠️ Tech Stack

### Frontend
- **React 18** - UI framework
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **React Router** - Navigation
- **Chart.js** - Data visualization
- **Axios** - HTTP client

### Backend
- **Node.js** - Runtime
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **JWT** - Authentication
- **bcrypt** - Password hashing
- **OpenAI API** - AI chatbot

## 🔐 Authentication

The app uses JWT-based authentication:
- Secure password hashing with bcrypt
- JWT tokens for session management
- Protected routes for user data
- Automatic token refresh

## 🤖 AI Chatbot

The chatbot is powered by OpenAI's GPT-4 with a custom prompt designed for mental health support:
- Empathetic and supportive responses
- Mental health-focused guidance
- Sentiment analysis for each message
- Conversation history tracking

## 📊 Mood Tracking

Users can track their daily mood using:
- 5-point emoji scale (😞 😐 🙂 😄 😍)
- Optional notes with each entry
- Visual trend analysis
- Mood statistics and insights

## 📖 Journal Features

- Private, secure journal entries
- AI-powered summaries
- Search and filter capabilities
- Export functionality

## 🧘 Mindfulness Exercises

- Guided breathing animations
- Calming quotes and affirmations
- Embedded meditation videos
- Progress tracking

## 🚀 Deployment

### Frontend (Vercel)
1. Connect your GitHub repository to Vercel
2. Set build command: `cd client && npm run build`
3. Set output directory: `client/dist`
4. Add environment variables if needed

### Backend (Render/Railway)
1. Connect your GitHub repository
2. Set build command: `cd server && npm install`
3. Set start command: `cd server && npm start`
4. Add environment variables:
   - `MONGODB_URI`
   - `JWT_SECRET`
   - `OPENAI_API_KEY`

### Database (MongoDB Atlas)
1. Create a free MongoDB Atlas cluster
2. Set up database access and network access
3. Get your connection string
4. Add it to your backend environment variables

## 🔧 Development

### Available Scripts

- `npm run dev` - Start both frontend and backend in development mode
- `npm run server` - Start only the backend server
- `npm run client` - Start only the frontend development server
- `npm run build` - Build the frontend for production
- `npm run install-all` - Install dependencies for all packages

### Code Style

- ESLint and Prettier configured
- Consistent code formatting
- TypeScript-like prop validation with PropTypes

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support, please open an issue in the GitHub repository or contact the development team.

---

**Note**: This application is designed for mental health support but is not a replacement for professional medical advice. Users experiencing severe mental health issues should seek help from qualified healthcare professionals. 