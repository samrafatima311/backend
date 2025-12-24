require('dotenv').config();
const { MongoClient } = require('mongodb');

const client = new MongoClient(process.env.MONGO_URI);

async function test() {
  try {
    await client.connect();
    console.log('MongoDB connected!');
    const db = client.db('chatbotDB');
    const collections = await db.collections();
    console.log(
      'Collections:',
      collections.map((c) => c.collectionName)
    );
    await client.close();
  } catch (err) {
    console.error('MongoDB connection failed:', err);
  }
}

test();
