const express = require('express');
const multer = require('multer');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
const storage = multer.memoryStorage();
const upload = multer({ storage });

module.exports = (filesCollection) => {
  // CREATE / UPLOAD FILE
  router.post(
    '/create',
    authMiddleware,
    upload.single('file'),
    async (req, res) => {
      try {
        if (!req.file) return res.status(400).json({ msg: 'No file uploaded' });

        const originalName = req.file.originalname || 'unnamed.txt';
        let content = '';

        if (originalName.toLowerCase().endsWith('.txt')) {
          content = req.file.buffer.toString();
        } else {
          return res
            .status(400)
            .json({ msg: 'Only .txt files are supported for now' });
        }

        const newFileDoc = {
          userId: req.user.id,
          fileName: originalName,
          content,
          data: req.file.buffer,
          createdAt: new Date(),
        };

        const result = await filesCollection.insertOne(newFileDoc);
        const newFile = { ...newFileDoc, _id: result.insertedId };

        res.json({ message: 'File uploaded and parsed', file: newFile });
      } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
      }
    }
  );

  // GET all files of logged-in user
  router.get('/', authMiddleware, async (req, res) => {
    try {
      const files = await filesCollection
        .find({ userId: req.user.id })
        .toArray();
      res.json(files);
    } catch (err) {
      res.status(500).json({ message: 'Server error' });
    }
  });

  // UPDATE file name
  router.put('/:id', authMiddleware, async (req, res) => {
    try {
      const { ObjectId } = require('mongodb');
      const file = await filesCollection.findOne({
        _id: new ObjectId(req.params.id),
      });
      if (!file) return res.status(404).json({ message: 'File not found' });

      if (req.body.filename) {
        await filesCollection.updateOne(
          { _id: new ObjectId(req.params.id) },
          { $set: { fileName: req.body.filename } }
        );
      }

      const updatedFile = await filesCollection.findOne({
        _id: new ObjectId(req.params.id),
      });
      res.json(updatedFile);
    } catch (err) {
      res.status(500).json({ message: 'Server error' });
    }
  });

  // DELETE file
  router.delete('/:id', authMiddleware, async (req, res) => {
    try {
      const { ObjectId } = require('mongodb');
      const file = await filesCollection.findOne({
        _id: new ObjectId(req.params.id),
      });
      if (!file) return res.status(404).json({ message: 'File not found' });

      await filesCollection.deleteOne({ _id: new ObjectId(req.params.id) });
      res.json({ message: 'File deleted successfully' });
    } catch (err) {
      res.status(500).json({ message: 'Server error' });
    }
  });

  return router;
};
