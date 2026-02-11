const mongoose = require('mongoose');
const User = require('./src/model/User');
const Group = require('./src/model/group');

const MONGO_URI = "mongodb://127.0.0.1:27017/financial_db";

async function checkDb() {
    try {
        await mongoose.connect(MONGO_URI);
        console.log("--- DB STATE ---");

        const users = await User.find({});
        console.log(`Users count: ${users.length}`);
        users.forEach(u => {
            console.log(`- ${u.email}: Credits=${u.credits}, ID=${u._id}`);
        });

        const groups = await Group.find({}).sort({ createdAt: -1 });
        console.log(`Groups count: ${groups.length}`);
        groups.forEach(g => {
            console.log(`- ${g.name}: Admin=${g.adminEmail}, Members=[${g.membersEmail}], CreatedAt=${g.createdAt || g.creatAt}`);
        });

    } catch (e) {
        console.error(e);
    } finally {
        await mongoose.disconnect();
    }
}

checkDb();
