const {Router} = require('express')
const authMiddleware= require('../middleware/auth.middleware')
const  TransactonController  = require('../controller/transaction.controller')

const transactionRoutes=Router();
//* POST /api/transaction/ - Create a new transaction from authenticated user's account to another account */
transactionRoutes.post("/" , authMiddleware.authMiddleware , TransactonController.createTransacton);
//* POST /api/transaction/system/initial-fund - Create an initial fund transaction from system account to authenticated user's account */
transactionRoutes.post("/system/initial-fund", authMiddleware.SystemAuthMiddleware, TransactonController.createInitialFundTransaction)

module.exports=transactionRoutes;

//phele hume postman me login karna hoga uske bad hi hum transaction create kar payenge
// Post api/auth/login system ko login krna h phele user ka account login kro uske bdd system account login kro uske bad hi hum transaction create kr payenge
//or jb system krlo nmongo db m jaake systemuser ki false ki jagah true krdo taki system account login ho jaye uske bad hi hum transaction create kr payenge