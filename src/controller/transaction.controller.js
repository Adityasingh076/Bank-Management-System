const transactionModel = require('../models/transaction.model');
const ledgerModel = require('../models/ledger.model')
const accountModel = require('../models/account.model')
const emailService = require('../services/email.service')
const mongoose = require("mongoose")

/*
* Validate Request
 */
async function createTransacton(req, res) {
    const { fromAccount, toAccount, amount, idempotencyKey } = req.body;
    if (!fromAccount || !toAccount || !amount || !idempotencyKey) {
        return res.status(400).json({ message: "fromAccount, toAccount, amount, idempotencyKey are required" })
    }
    const fromUserAccount = await accountModel.findOne({ _id: fromAccount }).populate("user")
    const toUserAccount = await accountModel.findOne({ _id: toAccount }).populate("user")

    if (!fromUserAccount || !toUserAccount) {
        return res.status(400).json({ message: "Invalid from account or to account" })
    }
    /*
    * IdempotencyKey
     */
    const isTransactionalreadyExist = await transactionModel.findOne({
        idempotencyKey: idempotencyKey
    })
    if (isTransactionalreadyExist) {
        if (isTransactionalreadyExist.status === "COMPLETE") {
            return res.status(200).json({ message: "transaction already proccessed", transaction: isTransactionalreadyExist })
        }
        if (isTransactionalreadyExist.status === "PENDING") {
            return res.status(200).json({ message: "transaction is still pending" })
        }
        if (isTransactionalreadyExist.status === "FAILED") {
            return res.status(500).json({ message: "transaction is failed" })
        }
        if (isTransactionalreadyExist.status === "REVERSED") {
            return res.status(500).json({ message: "transaction was reversed Please try again later" })
        }
    }
    /*
    * Check amount Status
    */
    if (fromUserAccount.status !== "ACTIVE" || toUserAccount.status !== "ACTIVE") {
        return res.status(500).json({ message: "Both account must be active" })
    }

    /*
    * Derive Sender balance from ledger
    */
    const balance = await fromUserAccount.getBalance()
    if (balance < amount) {
        return res.status(500).json({ message: `Insufficient Balance. Current Amount is ${balance} , Requested Amount is ${amount}` })
    }

    /*
    * Create Transaction (PENDING)
    */
    const session = await mongoose.startSession()

    session.startTransaction()

    const [transaction] = await transactionModel.create([{
        fromAccount,
        toAccount,
        amount,
        idempotencyKey,
        status: "PENDING",
    }], { session })

    await ledgerModel.create([{
        account: fromAccount,
        amount,
        transaction: transaction._id,
        type: "DEBIT",
    }], { session })

    await ledgerModel.create([{
        account: toAccount,
        amount,
        transaction: transaction._id,
        type: "CREDIT",
    }], { session })

    transaction.status = "COMPLETE"

    await transaction.save({ session })

    await session.commitTransaction()

    session.endSession()

    //* Send Email Notification (Async)
    await emailService.sendTransactionEmail(
        fromUserAccount.user.email,
        fromUserAccount.user.name,
        amount,
        toUserAccount._id
    )
    return res.status(201).json({ message: "Transaction completed successfully", transaction })
}
// * System Transaction for Initial Fund (Admin Only)
async function createInitialFundTransaction(req, res) {
    const { toAccount, amount, idempotencyKey } = req.body;
    if (!toAccount || !amount || !idempotencyKey) {
        return res.status(400).json({ message: "toAccount, amount, idempotencyKey are required" })
    }
    const toUserAccount = await accountModel.findOne({ _id: toAccount }).populate("user")
    if (!toUserAccount) {
        return res.status(400).json({ message: "Invalid to account" })
    }

    const fromAccount = await accountModel.findOne({
        user: req.user._id
    }).populate("user")
    if (!fromAccount) {
        return res.status(400).json({ message: "System account not found for the user" })
    }
    /*
    * Create Transaction (PENDING)
    */
    const session = await mongoose.startSession()
    session.startTransaction()
    const transaction = new transactionModel({
        fromAccount: fromAccount._id,
        toAccount,
        amount,
        idempotencyKey,
        status: "PENDING",
    })
    await transaction.save({ session })

    const DebitledgerEntry = await ledgerModel.create([{
        account: fromAccount,
        amount: amount,
        transaction: transaction._id,
        type: "DEBIT",
    }], { session })

    await (() => {
        return new Promise((resolve) => {
            setTimeout(resolve, 10000)
        })
    })()

    const CreditLedgerEntry = await ledgerModel.create([{
        account: toAccount,
        amount: amount,
        transaction: transaction._id,
        type: "CREDIT",
    }], { session })
    
    await transactionModel.findOneAndUpdate(
        { _id: transaction._id },
        { status: "COMPLETE" },
        { session }
    )

    transaction.status = "COMPLETE"
    await transaction.save({ session })

    await session.commitTransaction()
    session.endSession()
    console.log("FULL USER => ", toUserAccount.user)
    console.log("EMAIL => ", toUserAccount?.user?.email)
    await emailService.sendTransactionEmail(
        toUserAccount.user.email,
        toUserAccount.user.name,
        amount,
        toUserAccount._id
    )
    return res.status(201).json({ message: "Initial fund transaction completed successfully", transaction })
}

module.exports = { createTransacton, createInitialFundTransaction };