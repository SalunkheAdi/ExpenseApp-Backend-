const mongoose = require('mongoose');
const User = require('./src/model/User');
const { USER_ROLES } = require('./src/utility/userRoles');
const permissions = require('./src/utility/permissions');

// Hardcoded based on .env
const MONGO_URI = "mongodb://127.0.0.1:27017/financial_db";

async function inspectUsers() {
    try {
        await mongoose.connect(MONGO_URI);
        console.log("Connected to MongoDB.");

        const users = await User.find({});
        console.log(`Found ${users.length} users.`);

        users.forEach(user => {
            console.log("---------------------------------------------------");
            console.log(`User: ${user.email}`);
            console.log(`ID: ${user._id}`);
            console.log(`Role in DB: '${user.role}' (Type: ${typeof user.role})`);
            console.log(`Credits: ${user.credits}`);

            const hasRoleInConfig = USER_ROLES.includes(user.role);
            console.log(`Role exists in userRoles configuration? ${hasRoleInConfig}`);

            const userPermissions = permissions[user.role];
            console.log(`Permissions found: ${userPermissions ? JSON.stringify(userPermissions) : 'UNDEFINED'}`);

            if (userPermissions && userPermissions.includes('group:create')) {
                console.log("✅ User SHOULD be able to create groups.");
            } else {
                console.log("❌ User CANNOT create groups.");
            }
        });

    } catch (error) {
        console.error("Error:", error);
    } finally {
        await mongoose.disconnect();
    }
}

inspectUsers();
