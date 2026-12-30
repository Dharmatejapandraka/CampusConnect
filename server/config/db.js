
const mongoose = require("mongoose");

const connectDB = async () => {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI is missing");
        }

        const connection = await mongoose.connect(
            process.env.MONGO_URI
        );

        console.log("--------------------------------");
        console.log("MongoDB Connected Successfully");
        console.log("Host:", connection.connection.host);
        console.log("Database:", connection.connection.name);
        console.log("--------------------------------");

    } catch (error) {
        console.error("MongoDB Connection Failed:", error.message);
        throw error;
    }
};

module.exports = connectDB;
