const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config();

// Debug: Log the PORT value
console.log('PORT from env:', process.env.PORT);
console.log('All env variables:', process.env);

// Initialize Express app
const app = express();

// Middleware
app.use(express.json());
app.use(cors());

// Define routes
app.use('/api/users', require('./routes/api/users'));
app.use('/api/auth', require('./routes/api/auth'));
app.use('/api/movies', require('./routes/api/movies'));
app.use('/api/recommendations', require('./routes/api/recommendations'));

// Connect to MongoDB
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/movieapp');
    console.log('MongoDB Connected...');
  } catch (err) {
    console.error('MongoDB connection error:', err.message);
    console.log('⚠️  MongoDB not available - App will run with limited functionality');
    console.log('📝 User registration/login will not work without database');
    console.log('🎬 Movie browsing and search will work with mock data');
    console.log('💡 To enable full features, set up MongoDB Atlas (see setup-mongodb-atlas.md)');
    // Don't exit process, let the app run without database for now
    console.log('✅ Continuing without database connection...');
  }
};

// Call the connectDB function
connectDB();

// Serve static assets in production
if (process.env.NODE_ENV === 'production') {
  // Set static folder
  app.use(express.static('client/build'));

  app.get('*', (req, res) => {
    res.sendFile(path.resolve(__dirname, 'client', 'build', 'index.html'));
  });
}

// Define PORT
const PORT = process.env.PORT || 5008;

// Debug: Log the PORT that will be used
console.log('PORT that will be used:', PORT);

// Start server
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));