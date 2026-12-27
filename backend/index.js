const express = require('express');
const mongoose = require('mongoose');

//require routes
const userRoute = require('./routes/userRoute');
const categoryRoute = require('./routes/categoryRoute');
const customerRoute = require('./routes/customerRoute');
const supplierRoute = require('./routes/supplierRoute');
const productRoute = require('./routes/productRoute');
const counterRoute = require('./routes/counterRoute');
const saleRoute = require('./routes/saleRoute');
const purchaseRoute = require('./routes/purchaseRoute');
const authRoute = require('./routes/authRoute')
const uploadRoute = require('./routes/uploadRoute');
const reportRoute = require('./routes/reportRoute');
const app = express();

require('dotenv').config()

const port = process.env.PORT || 3000;
const mongoURI = process.env.MONGODB_URI; // mongo_uri from .env
//use cross origin resource sharing
const cors = require('cors');
app.use(cors());

// IMPORTANT: Parse incoming JSON data
app.use(express.json());

//register routes
app.use('/api/users', userRoute);
app.use('/api/categories',categoryRoute);
app.use('/api/customers',customerRoute);
app.use('/api/suppliers',supplierRoute);
app.use('/api/products',productRoute);
app.use('/api/counters',counterRoute);
app.use('/api/sales',saleRoute);
app.use('/api/purchases',purchaseRoute);
app.use('/api/auth',authRoute)
app.use('/api/uploads', uploadRoute);

app.use('/api/reports', reportRoute);
//serve static files from public folder
app.use('/public', express.static('public'));

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'health' });
});
app.get('/', (req, res) => {
  res.send('Welcome to the API');
});

mongoose.connect(mongoURI)
  .then(() => console.log('Connected!'));
  
app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});

