const User = require('../models/user.model');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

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

const register = async (req, res) => {
    try{
        const { name, email, password } = req.body;

        if(!name || !email || !password){
            return res.status(400).json({
                success: false,
                message: 'Name, email and password are required.'
            });
        }

        if(password.length < 8){
            return res.status(400).json({
                success: false,
                message: 'Use a 8 digit password for more security'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({email: normalizedEmail});

        if(existingUser){
            return res.status(409).json({
                success: false,
                message: 'An account with this email already exists'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: 'JOB_SEEKER'
        });

        const token = generateToken(user);

        return res.status(201).json({
            success: true,
            message: 'Registration successfull',
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch(error){
        console.error('Registration error', error.message);

        if(error.code === 11000){
            return res.status(409).json({
                success: false,
                message: 'An account with this email already exists'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Registration failed. Pleas try again'
        });
    }
};

const login = async (req, res) => {
    try{
        const {email, password} = req.body;

        if(!email || !password){
            return res.status(400).json({
                success: false,
                message: 'Email and password are required'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const user = await User.findOne({ email: normalizedEmail }).select('+password');

        if(!user || !(await bcrypt.compare(password, user.password))){
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        if(!user.isActive){
            return res.status(403).json({
                success: false,
                message: 'Your account is deactivated'
            });
        }

        const token = generateToken(user);

        return res.status(200).json({
            success: true,
            message: 'Login done',
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch(error){
        console.error('Login error', error.message);

        return res.status(500).json({
            success: false,
            message: 'Login failed. Please try again'
        });
    }
};


const getMe = async (req, res) => {
    try {
        return res.status(200).json({
            success: true,
            user: {
                id: req.user._id,
                name: req.user.name,
                email: req.user.email,
                role: req.user.role,
                isActive: req.user.isActive
            }
        });

    } catch (error) {
        console.error('Get current user error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Unable to retrieve user details.'
        });
    }
};


module.exports = { register, login, getMe };