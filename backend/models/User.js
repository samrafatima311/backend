// models/user.js
// No mongoose needed

module.exports = function (usersCollection) {
  const { ObjectId } = require('mongodb');

  return {
    // Create a new user
    async createUser(data) {
      const result = await usersCollection.insertOne({
        name: data.name,
        email: data.email,
        password: data.password,
        role: data.role || 'user',
        createdAt: new Date(),
      });
      return result;
    },

    // Find user by email
    async findByEmail(email) {
      return await usersCollection.findOne({ email });
    },

    // Find user by ID
    async findById(userId) {
      return await usersCollection.findOne({ _id: new ObjectId(userId) });
    },

    // Update user role
    async updateRole(userId, role) {
      return await usersCollection.updateOne(
        { _id: new ObjectId(userId) },
        { $set: { role } }
      );
    },
  };
};
