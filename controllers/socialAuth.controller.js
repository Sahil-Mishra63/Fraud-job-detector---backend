
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

// Generate the same JWT format used by existing login.
const generateToken = (user) => {
    return jwt.sign(
        {
            sub: user._id.toString(),
            role: user.role
        },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || '1d'
        }
    );
};

// Create a short-lived, one-time authorization code.
// The JWT itself will never be placed in the browser URL.
const createSocialLoginCode = (user) => {
    const code = crypto.randomBytes(32).toString('hex');

    const token = generateToken(user);

    const codeHash = crypto
        .createHash('sha256')
        .update(code)
        .digest('hex');

    return {
        code,
        token,
        codeHash
    };
};

const pendingCodes = new Map();

const socialLoginSuccess = (req, res) => {
    const { code, token, codeHash } = createSocialLoginCode(req.user);

    pendingCodes.set(codeHash, {
        token,
        user: {
            id: req.user._id,
            name: req.user.name,
            email: req.user.email,
            role: req.user.role,
            isActive: req.user.isActive
        },
        expiresAt: Date.now() + 60 * 1000
    });

    const frontendUrl = process.env.FRONTEND_URL;

    return res.redirect(
        `${frontendUrl}/auth/callback?code=${encodeURIComponent(code)}`
    );
};

const exchangeSocialCode = (req, res) => {
    const { code } = req.body;

    if (!code || typeof code !== 'string') {
        return res.status(400).json({
            success: false,
            message: 'Authorization code is required.'
        });
    }

    const codeHash = crypto
        .createHash('sha256')
        .update(code)
        .digest('hex');

    const storedCode = pendingCodes.get(codeHash);

    if (!storedCode) {
        return res.status(401).json({
            success: false,
            message: 'Invalid or already used authorization code.'
        });
    }

    pendingCodes.delete(codeHash);

    if (storedCode.expiresAt < Date.now()) {
        return res.status(401).json({
            success: false,
            message: 'Authorization code has expired.'
        });
    }

    return res.status(200).json({
        success: true,
        message: 'Social login successful.',
        token: storedCode.token,
        user: storedCode.user
    });
};

module.exports = {
    socialLoginSuccess,
    exchangeSocialCode
};
