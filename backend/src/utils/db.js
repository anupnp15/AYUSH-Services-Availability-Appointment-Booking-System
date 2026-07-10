require('dotenv').config();
const mongoose = require('mongoose');



module.exports = async function connectDB() {
  const uri =  'mongodb://127.0.0.1:27017/ayush';
  mongoose.set('strictQuery', false);
  await mongoose.connect(uri, {
    dbName:  'ayush',
  });
    console.log("MongoDB Connected");
};

