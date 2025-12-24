// models/chatbot.js
// No mongoose needed

// This function returns helper methods for the chatbots collection
module.exports = function (chatbotsCollection) {
  return {
    // Create a new chatbot
    async createChatbot(data) {
      const result = await chatbotsCollection.insertOne({
        userId: data.userId, // store as string or ObjectId
        fileId: data.fileId, // store as string or ObjectId
        code: data.code,
        title: data.title || 'My Chatbot',
        qa: data.qa || [],
        createdAt: new Date(),
      });
      return result;
    },

    // Find chatbots by userId
    async findByUserId(userId) {
      return await chatbotsCollection.find({ userId }).toArray();
    },

    // Find by chatbot ID
    async findById(chatbotId) {
      const { ObjectId } = require('mongodb');
      return await chatbotsCollection.findOne({ _id: new ObjectId(chatbotId) });
    },

    // Update QA array for a chatbot
    async addQA(chatbotId, question, answer) {
      const { ObjectId } = require('mongodb');
      return await chatbotsCollection.updateOne(
        { _id: new ObjectId(chatbotId) },
        { $push: { qa: { question, answer } } }
      );
    },
  };
};
