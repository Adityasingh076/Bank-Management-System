const usermodel = require('../models/user.model')
const blackListModel = require('../models/blackList.model')
const jwt = require("jsonwebtoken");
const emailservice = require('../services/email.service');

/**
 * - user register controller
 * - post /api/auth/register
 */
async function register(req, res) {
    const { email, name, password } = req.body;
    const existingUser = await usermodel.findOne({ email: email });
    if (existingUser) {
        res.status(422).json({ message: "User already register please try again...!", status: "failed" })
    }
    const user = await usermodel.create({ email, password, name })
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET)
    res.cookie("token", token);
    res.status(200).json({ message: "Login successful", user: user, token });
    await emailservice.sendTestEmail(user.email, user.name);
}

async function login(req, res) {
    const { email, password } = req.body;
    const user = await usermodel.findOne({ email }).select("+password");
    if (!user) {
        res.status(400).json({ message: "Invalid user or password...!" })
    }
    const isMatch = await user.comparepassword(password);
    if (!isMatch) {
        res.status(400).json({ message: "Invalid password" })
    }
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET)
    res.cookie("token", token)
    res.status(200).json({ message: "Login successfully..!", user: user, token })

}

//User Logout
async function logout(req, res) {
    const token = req.cookies.token;
    if (!token) {
        return res.status(400).json({ message: "Token not found" });
    }
    await blackListModel.create({ token });
    res.clearCookie("token");
    res.status(200).json({ message: "Logout successfully..!" })
}
module.exports = { register, login, logout };