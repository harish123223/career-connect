const mongoose = require('mongoose');

async function connectDB() {
  const uri=(process.env.MONGO_URI || process.env.MONGODB_URI || '').trim();
  if (!uri) throw new Error('Missing MONGO_URI');
  await mongoose.connect(uri,{serverSelectionTimeoutMS:15000});
  console.log('MongoDB connected');
}
module.exports = connectDB;
