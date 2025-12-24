// models/file.js
// No mongoose needed

module.exports = function (filesCollection) {
  const { ObjectId } = require('mongodb');

  return {
    // Create a new file
    async createFile(data) {
      const result = await filesCollection.insertOne({
        user: new ObjectId(data.user), // store as ObjectId
        fileName: data.fileName,
        content: data.content,
        createdAt: new Date(),
      });
      return result;
    },

    // Find files by user ID
    async findByUserId(userId) {
      return await filesCollection
        .find({ user: new ObjectId(userId) })
        .toArray();
    },

    // Find file by ID
    async findById(fileId) {
      return await filesCollection.findOne({ _id: new ObjectId(fileId) });
    },

    // Update file content
    async updateContent(fileId, newContent) {
      return await filesCollection.updateOne(
        { _id: new ObjectId(fileId) },
        { $set: { content: newContent } }
      );
    },
  };
};
