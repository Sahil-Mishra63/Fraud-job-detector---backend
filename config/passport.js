
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const User = require('../models/user.model');

passport.use(
    new GoogleStrategy(
        {
            clientID: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            callbackURL: process.env.GOOGLE_CALLBACK_URL
        },
        async (accessToken, refreshToken, profile, done) => {
            try {
                // Get the Google account email.
                const email = profile.emails?.[0]?.value?.toLowerCase();

                // Only allow verified Google email addresses.
                if (!email || profile._json?.email_verified !== true) {
                    return done(null, false, {
                        message: 'Google email must be verified.'
                    });
                }

                // Find an existing account and explicitly retrieve its password.
                let user = await User.findOne({
                    $or: [
                        { googleId: profile.id },
                        { email: email }
                    ]
                }).select('+password');

                if (user) {

                    // Reject inactive accounts.
                    if (!user.isActive) {
                        return done(null, false, {
                            message: 'Your account is deactivated.'
                        });
                    }

                    // Prevent linking a different Google account.
                    if (user.googleId && user.googleId !== profile.id) {
                        return done(null, false, {
                            message: 'This account is linked to another Google account.'
                        });
                    }

                    // Do not automatically link existing password accounts.
                    if (!user.googleId && user.password) {
                        return done(null, false, {
                            message: 'Please log in using your existing email and password.'
                        });
                    }

                    // Link Google to an existing account without a password.
                    if (!user.googleId) {
                        user.googleId = profile.id;
                        await user.save();
                    }

                } else {

                    // Create a new Google user.
                    user = await User.create({
                        name: profile.displayName || email.split('@')[0],
                        email: email,
                        googleId: profile.id,
                        role: 'JOB_SEEKER'
                    });
                }

                // Do not pass the password hash further.
                user.password = undefined;

                return done(null, user);

            } catch (error) {
                return done(error, false);
            }
        }
    )
);

module.exports = passport;
