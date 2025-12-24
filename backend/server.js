require('dotenv').config();
const express = require('express');
const { MongoClient } = require('mongodb');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const uri = process.env.MONGO_URI;
const client = new MongoClient(uri);

async function startServer() {
  console.log(process.env.MONGO_URI.length);
  try {
    await client.connect();
    console.log('MongoDB connected');

    const db = client.db('chatbotDB'); // Your database name
    const authCollection = db.collection('auth');
    const filesCollection = db.collection('files');
    const chatbotsCollection = db.collection('chatbots');

    // Routes
    app.use('/api/auth', require('./routes/auth')(authCollection));
    app.use('/api/files', require('./routes/files')(filesCollection));
    app.use(
      '/api/chatbots',
      require('./routes/chatbots')(chatbotsCollection, filesCollection)
    );

    const PORT = 5000;
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  } catch (err) {
    console.error('MongoDB connection error:', err);
  }
}

startServer();
