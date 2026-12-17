const mongoose = require('mongoose');

require('dotenv').config();
const bcrypt = require('bcryptjs');

const connectDB = require('../config/database.js');
const User = require('../models/user.model.js');


const seedAdmin = async () => {
    try{
        const adminName = process.env.ADMIN_NAME;
        const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase().trim();
        const adminPassword = process.env.ADMIN_PASSWORD;

        if(!adminName || !adminEmail || !adminPassword){
            throw new Error(
                'Please configure ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in .env'
            );
        }

        if(adminPassword.length < 12){
            throw new Error(
                'Make sure to have a 12 digit password for more security'
            );
        }

        await connectDB();
        await User.init();

        const existingAdmin = await User.findOne({role: 'ADMIN'});

        if(existingAdmin){
            console.log('An Admin account already exists.');
            console.log('Admin email ', existingAdmin.email);
            return;
        }

        const existingUser = await User.findOne({email: adminEmail});
        if(existingUser){
            throw new Error('This email already belong to another account, Choose a different Admin email');
        }

        const hashedPassword = await bcrypt.hash(adminPassword, 12);

        const admin = await User.create({
            name: adminName,
            email: adminEmail,
            password: hashedPassword,
            role: 'ADMIN'
        });

        console.log('ADMIN ACCOUNT CREATED SUCCESSFULLY');
        console.log('Admin ID:', admin._id);
        console.log('Admin Email:', admin.email);
        console.log('Admin Role:', admin.role);
    } catch(error){
        console.error('Admin seeding failed', error.message);
        process.exitCode = 1;
    } finally{
        const mongoose = await import('mongoose');
        await mongoose.default.connection.close();
    }
};

seedAdmin();