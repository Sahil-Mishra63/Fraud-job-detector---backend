
const express = require('express');
const passport = require('../config/passport');

const {
    socialLoginSuccess,
    exchangeSocialCode
} = require('../controllers/socialAuth.controller');

const router = express.Router();

// Start Google login
router.get(
    '/google',
    passport.authenticate('google', {
        scope: ['profile', 'email'],
        state: true
    })
);

// Google callback
router.get(
    '/google/callback',
    (req, res, next) => {
        passport.authenticate('google', {
            session: false
        }, (error, user, info) => {

            if (error) {
                console.error('Google OAuth Error:', error);
                return res.redirect(
                    `${process.env.FRONTEND_URL}/login?error=google_login_failed`
                );
            }

            if (!user) {
                console.error('Google OAuth Failed:', info?.message || 'Unknown reason');
                return res.redirect(
                    `${process.env.FRONTEND_URL}/login?error=google_login_failed`
                );
            }

            req.user = user;
            next();
        })(req, res, next);
    },
    socialLoginSuccess
);

// Exchange the temporary authorization code
router.post('/exchange', exchangeSocialCode);

module.exports = router;
