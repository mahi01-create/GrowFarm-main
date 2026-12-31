const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

mongoose.set('strictQuery', false);

const URI = process.env.MONGO_URI;

if (!URI) {
    console.warn('WARNING: MONGO_URI is not set. Create server/.env from server/.env.example with your MongoDB connection string.');
} else {
    mongoose.connect(URI).catch((err) => {
        console.error('Error into connect to the database:', err.message);
    });
}

const db = mongoose.connection;

db.on('error', console.error.bind(console, 'Error into connect to the database'));

db.once('open', function () {
    console.log("/////Database is connected successfully/////");
});

module.exports = db;





// const connectDB = async () => {
//     await mongoose.connect(URI, {
//       useUnifiedTopology: true,
//       useNewUrlParser: true
//     });
//     console.log('db connected..!');
//   };
  
//   module.exports = connectDB;
  




