const mongoose = require('mongoose');
const User = require('./src/model/User');
const Group = require('./src/model/group');

const MONGO_URI = "mongodb://127.0.0.1:27017/financial_db";

async function checkDb() {
    try {
        await mongoose.connect(MONGO_URI);
        console.log("Connected to MongoDB.");

        const userCount = await User.countDocuments();
        const groupCount = await Group.countDocuments();

        console.log(`Users: ${userCount}`);
        console.log(`Groups: ${groupCount}`);

        const lastUser = await User.findOne().sort({ _id: -1 });
        if (lastUser) {
            console.log("Last User:", { email: lastUser.email, credits: lastUser.credits, role: lastUser.role });
        }

        const lastGroup = await Group.findOne().sort({ createdAt: -1 });
        if (lastGroup) {
            console.log("Last Group:", { name: lastGroup.name, adminEmail: lastGroup.adminEmail, createdAt: lastGroup.createdAt });
        } else {
            const lastGroupOld = await Group.findOne().sort({ creatAt: -1 });
            if (lastGroupOld) {
                console.log("Last Group (old schema):", { name: lastGroupOld.name, adminEmail: lastGroupOld.adminEmail, creatAt: lastGroupOld.creatAt });
            }
        }

    } catch (e) {
        console.error(e);
    } finally {
        await mongoose.disconnect();
    }
}

checkDb();
