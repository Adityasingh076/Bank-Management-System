require('dotenv').config();
const nodemailer = require('nodemailer');
const { google } = require('googleapis');

const oauth2Client = new google.auth.OAuth2(
    process.env.CLIENT_ID,
    process.env.CLIENT_SECRET,
    'https://developers.google.com/oauthplayground'
);

oauth2Client.setCredentials({
    refresh_token: process.env.REFRESH_TOKEN,
});

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        type: 'OAuth2',
        user: process.env.EMAIL_USER,
        clientId: process.env.CLIENT_ID,
        clientSecret: process.env.CLIENT_SECRET,
        refreshToken: process.env.REFRESH_TOKEN,
    },
});

// NOTE: do not verify connection at startup using XOAUTH2 refresh tokens
// because a revoked/expired refresh token will cause an "invalid_grant" error
// and surface during app startup. We instead fetch an access token per-send.

// Create or refresh access token using the OAuth2 client
const getAccessToken = async () => {
    try {
        const res = await oauth2Client.getAccessToken();
        return res?.token || res;
    } catch (err) {
        const msg = err?.response?.data || err?.message || err;
        console.error('Failed to create access token:', msg);
        if (String(msg).includes('invalid_grant')) {
            console.error('\nOAuth error: refresh token appears expired or revoked.');
            console.error('Steps to fix:');
            console.error('- Go to Google Cloud Console and ensure your OAuth client (CLIENT_ID) is active.');
            console.error("- Use https://developers.google.com/oauthplayground to re-authorize and generate a new REFRESH_TOKEN.\n  * In OAuth Playground: click the gear icon, check 'Use your own OAuth credentials', enter your client id/secret, select Gmail scopes (https://mail.google.com/), authorize, then Exchange authorization code for tokens to get a refresh token.");
        }
        throw err;
    }
};

// Function to send email, always using a fresh access token
const sendEmail = async (to, subject, text, html) => {
    try {
        const accessToken = await getAccessToken();

        const info = await transporter.sendMail({
            from: `"Backend-Ledger" <${process.env.EMAIL_USER}>`, // sender address
            to, // list of receivers
            subject, // Subject line
            text, // plain text body
            html, // html body
            auth: {
                type: 'OAuth2',
                user: process.env.EMAIL_USER,
                accessToken,
            },
        });

        console.log('Message sent: %s', info.messageId);
        console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
        return info;
    } catch (error) {
        console.error('Error sending email:', error);
        try {
            const msg = error?.response?.data || error?.message || error;
            if (error && (error.code === 'EAUTH' || String(msg).includes('invalid_grant'))) {
                console.error('\nAuthentication failed: your refresh token may be expired or revoked.');
                console.error('Recreate the REFRESH_TOKEN using OAuth2 Playground as described in the README or in logs above.');
            }
        } catch (e) {
            // ignore
        }
        throw error;
    }
};

async function sendTestEmail(userEmail, name) {
    const subject = 'Welcome to Backend-Ledger!';
    const text = `Hello ${name},\n\nThank you for registering with Backend-Ledger. We're excited to have you on board! If you have any questions or need assistance, feel free to reach out to our support team.\n\nBest regards,\nThe Backend-Ledger Team`;
    const html = `<p>Hello ${name},</p><p>Thank you for registering with Backend-Ledger. We're excited to have you on board! If you have any questions or need assistance, feel free to reach out to our support team.</p><p>Best regards,<br>The Backend-Ledger Team</p>`;

    await sendEmail(userEmail, subject, text, html);

}
async function sendTransactionEmail(userEmail, name, amount, toAccount) {
    const subject = 'Transaction Successful';
    const text = `Hello ${name} , \n\n Your transaction of $${amount} to account ${toAccount} was successful.\n\n Best regards ,\n The Backend Ledger Team`;
    const html = `<p>Hello ${name} ,</p><p>Your transaction of $${amount} to account ${toAccount} was successful.</p><p>Best regards,<br>The Backend Ledger Team</p>`;

    await sendEmail(userEmail, subject, text, html);
}
async function sendTransactionFailedEmail(userEmail, name, amount, toAccount) {
    const subject = 'Transaction Failed';
    const text = `Hello ${name} , \n\n We regret to inform you that your transaction of $${amount} to account ${toAccount} has failed.\n\n Please try again later or contact support if the issue persists.\n\n Best regards ,\n The Backend Ledger Team`;
    const html = `<p>Hello ${name} ,</p><p>We regret to inform you that your transaction of $${amount} to account ${toAccount} has failed.</p><p>Please try again later or contact support if the issue persists.</p><p>Best regards,<br>The Backend Ledger Team</p>`;

    await sendEmail(userEmail, subject, text, html);
}

module.exports = { sendTestEmail , sendTransactionEmail , sendTransactionFailedEmail }