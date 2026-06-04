const mongoose = require('mongoose');

const blackListSchema = new mongoose.Schema({
    token: {
        type: String,
        required: [true, "Token is required for blacklisting"],
        unique: true
    },
}, {
    timestamps: true
})

blackListSchema.index({ createdAt: 1 }, {
    expireAfterSeconds: 60 * 60 * 24 * 3 // 3days
})

const blackListModel = mongoose.model("BlackList", blackListSchema)
module.exports = blackListModel;