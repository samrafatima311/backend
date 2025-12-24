const express = require('express');
const authMiddleware = require('../middleware/auth');

module.exports = (chatbotsCollection, filesCollection) => {
  const router = express.Router();

  // CREATE CHATBOT
  router.post('/create', authMiddleware, async (req, res) => {
    try {
      const { fileId, title } = req.body;
      const { ObjectId } = require('mongodb');

      // 1. Find uploaded file
      const file = await filesCollection.findOne({ _id: new ObjectId(fileId) });
      if (!file) return res.status(404).json({ msg: 'File not found' });

      // 2. Parse file content into Q/A
      const lines = file.content.split('\n').filter((l) => l.trim() !== '');
      const qa = [];
      for (let i = 0; i < lines.length; i += 2) {
        const question = lines[i]?.replace(/^Q:\s*/i, '').trim();
        const answer = lines[i + 1]?.replace(/^A:\s*/i, '').trim();
        if (question && answer) qa.push({ question, answer });
      }

      // 3. Create chatbot FIRST (to get _id)
      const chatbotDoc = {
        userId: req.user.id,
        fileId,
        title: title || 'My Chatbot',
        qa,
        code: '',
        createdAt: new Date(),
      };

      const result = await chatbotsCollection.insertOne(chatbotDoc);
      const chatbot = { ...chatbotDoc, _id: result.insertedId };

      // 4. Generate embed code using REAL chatbot._id
      const embedCode = `<script>
(function(){
  const chatbotId = "${chatbot._id}";
  const chatBox = document.createElement("div");
  chatBox.style="position:fixed;bottom:20px;right:20px;width:300px;height:400px;border:1px solid #ccc;background:#fff;z-index:9999;font-family:Arial;";
  
  const messages = document.createElement("div");
  messages.style="height:85%;overflow:auto;padding:8px;";
  
  const input = document.createElement("input");
  input.placeholder="Type a message...";
  input.style="width:100%;height:15%;box-sizing:border-box;padding:5px;";
  
  chatBox.appendChild(messages);
  chatBox.appendChild(input);
  document.body.appendChild(chatBox);

  input.addEventListener("keydown", async function(e){
    if(e.key === "Enter" && input.value){
      const userMsg = input.value;
      messages.innerHTML += "<div><b>You:</b> " + userMsg + "</div>";
      input.value = "";

      const res = await fetch("/api/chatbots/chat/" + chatbotId, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMsg })
      });

      const data = await res.json();
      messages.innerHTML += "<div><b>Bot:</b> " + data.answer + "</div>";
      messages.scrollTop = messages.scrollHeight;
    }
  });
})();
</script>`;

      // 5. Save embed code
      await chatbotsCollection.updateOne(
        { _id: chatbot._id },
        { $set: { code: embedCode } }
      );
      chatbot.code = embedCode;

      res.json({
        msg: 'Chatbot created successfully',
        chatbot,
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ msg: 'Server error' });
    }
  });

  // GET all chatbots of logged-in user
  router.get('/', authMiddleware, async (req, res) => {
    try {
      const { ObjectId } = require('mongodb');
      const chatbots = await chatbotsCollection
        .find({ userId: req.user.id })
        .toArray();
      res.json(chatbots);
    } catch (err) {
      res.status(500).json({ msg: 'Server error' });
    }
  });

  // DELETE chatbot
  router.delete('/:id', authMiddleware, async (req, res) => {
    try {
      const { ObjectId } = require('mongodb');
      const chatbot = await chatbotsCollection.findOne({
        _id: new ObjectId(req.params.id),
      });
      if (!chatbot) return res.status(404).json({ msg: 'Chatbot not found' });

      await chatbotsCollection.deleteOne({ _id: new ObjectId(req.params.id) });
      res.json({ msg: 'Chatbot deleted successfully' });
    } catch (err) {
      res.status(500).json({ msg: 'Server error' });
    }
  });

  // CHAT WITH BOT (keyword matching)
  router.post('/chat/:id', async (req, res) => {
    try {
      const { message } = req.body;
      const { ObjectId } = require('mongodb');
      const chatbot = await chatbotsCollection.findOne({
        _id: new ObjectId(req.params.id),
      });
      if (!chatbot) return res.status(404).json({ msg: 'Chatbot not found' });

      const match = chatbot.qa.find((q) =>
        message.toLowerCase().includes(q.question.toLowerCase())
      );

      res.json({
        answer: match ? match.answer : "Sorry, I don't know the answer.",
      });
    } catch (err) {
      res.status(500).json({ msg: 'Server error' });
    }
  });

  return router;
};
