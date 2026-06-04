const mongoose = require("mongoose");

async function connectDB() {
    const dbUri = process.env.MONGO_URI;

    try {
        console.log("Attempting to connect to MongoDB...");
        await mongoose.connect(dbUri, {
            serverSelectionTimeoutMS: 5000,
            socketTimeoutMS: 45000,
        });
        console.log("DB Connected Successfully!");
    } catch (err) {
        console.error("Database connection error details:");
        console.error("Message:", err.message);
        console.error("Reason:", err.reason);
    }
}

module.exports = connectDB;
