require('dotenv').config();
const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

// 1. Database Connection
// Replace your current mongoose.connect block with this:
const dbURI = process.env.MONGO_URI;

if (!dbURI) {
    console.error("❌ ERROR: MONGO_URI is not defined in your .env file!");
    process.exit(1);
}

mongoose.connect(dbURI)
    .then(() => console.log("✅ MongoDB Connected Successfully!"))
    .catch(err => console.log("❌ Connection Error:", err));

// 2. The Schema
const Complaint = mongoose.model('Complaint', new mongoose.Schema({
    problem_id: { type: String, required: true, unique: true },
    description: String,
    status: { type: String, default: "Pending" },
    images: {
        pending_url: { type: String, default: "" },
        progress_url: { type: String, default: "" },
        completed_url: { type: String, default: "" }
    }
}));

// 3. The Real-Time Watcher
Complaint.watch().on('change', (change) => {
    if (change.operationType === 'insert' || change.operationType === 'update') {
        console.log("📢 Change detected, pushing to Flutter...");
        io.emit('complaint_update', change.fullDocument || change.updateDescription);
    }
});

// 4. Default Route
app.get('/', (req, res) => res.send('Citizen API is Live!'));

// 5. Start Server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));