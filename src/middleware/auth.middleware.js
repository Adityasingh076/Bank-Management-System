const usermodel = require("../models/user.model")
const jwt = require("jsonwebtoken")
const blackListModel = require("../models/blackList.model")


    async function authMiddleware(req, res, next) {
    const token = req.cookies.token || req.headers.authorization?.split(" ")[1]
    if (!token) {
        return res.status(401).json({ message: "Unauthorized access,token is missing.." })
    }

    const isBlacklisted = await blackListModel.findOne({ token })
    if (isBlacklisted) {
        return res.status(401).json({ message: "Unauthorized access, token is blacklisted.." })
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        const user = await usermodel.findById(decoded.id)
        req.user = user
        return next()
    } catch (err) {
        return res.status(401).json({ message: "Token is invalid.." })
    }
}

async function SystemAuthMiddleware(req, res, next) {
    const token = req.cookies.token || req.headers.authorization?.split(" ")[1]
    
    if (!token) {
        return res.status(401).json({ message: "Unauthorized access,token is missing.." })
    }

    const isBlacklisted = await blackListModel.findOne({ token })
    if (isBlacklisted) {
        return res.status(401).json({ message: "Unauthorized access, token is blacklisted.." })
    }

    try{
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        const user = await usermodel.findById(decoded.id).select("+SystemUser")
        if(!user.SystemUser){
            return res.status(403).json({ message: "Forbidden access, not a system user.." })
        }
        req.user = user
        return next()
    } catch (err) {
        return res.status(401).json({ message: "Token is invalid.." })
    }
}
module.exports={authMiddleware, SystemAuthMiddleware}