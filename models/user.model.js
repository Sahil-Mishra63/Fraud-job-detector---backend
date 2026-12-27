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
        password: {
            type: String,
            required: true,
            select: false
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
    {role: 1},
    {
        unique: true,
        partialFilterExpression: { role: 'ADMIN' }
    }
);


module.exports = mongoose.model('User', userSchema);