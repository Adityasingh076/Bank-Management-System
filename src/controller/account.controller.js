const accountmodel = require("../models/account.model")

async function createAccount(req, res) {
    const user = req.user;
    const account = await accountmodel.create({
        user: user._id
    })
    res.status(201).json({ message: "Account created successfully... :)", account })
}

async function getAccountDetails(req , res){
    const user = req.user;
    const account = await accountmodel.find({ user: user._id })
    if(!account){
        return res.status(404).json({ message: "Account not found for the user" })
    }
    return res.status(200).json({ message: "Account details fetched successfully", account: account.map(acc => ({ _id: acc._id, status: acc.status, currency: acc.currency })) })
}

async function getAccountBalance(req , res){
    const user = req.user;
    const accountId = req.params.id;
    const account = await accountmodel.findOne({ _id: accountId, user: user._id })
    if(!account){
        return res.status(404).json({ message: "Account not found for the user" })
    }
    const balance = await account.getBalance()
    return res.status(200).json({ message: "Account balance fetched successfully", accountId: account._id, balance: balance })
}
module.exports = { createAccount, getAccountDetails, getAccountBalance };