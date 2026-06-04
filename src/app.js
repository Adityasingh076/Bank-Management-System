const express = require('express');
const mongoose = require('mongoose');
const cookie = require('cookie-parser');
const model = require('./models/user.model')
const authrouter = require("./routes/auth.routes")
const accountrouter=require("./routes/account.routes")
const transactionrouter= require("./routes/transaction.routes")
const app = express();

app.use(express.json());
app.use(cookie());

// first login and registration routes
app.use("/api/auth", authrouter);

//then account related routes
app.use("/api/account" , accountrouter)

//then transaction related routes
//first
app.use("/api/transaction" , transactionrouter)



module.exports = app;