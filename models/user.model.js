
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        // Password is required only for normal email registration.
        password: {
            type: String,
            select: false,
            required: function () {
                return !this.googleId && !this.githubId;
            }
        },

        // Google account ID
        googleId: {
            type: String,
            unique: true,
            sparse: true
        },

        // GitHub account ID
        githubId: {
            type: String,
            unique: true,
            sparse: true
        },

        role: {
            type: String,
            enum: ['ADMIN', 'JOB_SEEKER'],
            default: 'JOB_SEEKER',
            required: true
        },

        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

userSchema.index(
    { role: 1 },
    {
        unique: true,
        partialFilterExpression: { role: 'ADMIN' }
    }
);

module.exports = mongoose.model('User', userSchema);
