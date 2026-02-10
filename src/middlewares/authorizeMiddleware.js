const permission = require('../utility/permissions');
const fs = require('fs');
const path = require('path');


const authorize = (requiredPermission) => {
    return (request, response, next) => {
        // AuthMiddleware must run before this middleware so that
        //we can have access to user object
        const user = request.user;

        if (!user) {
            return response.status(401).json({ message: "Unauthorized access " });
        }

        const userPermissions = permission[user.role] || [];
        if (!userPermissions.includes(requiredPermission)) {
            const logLine = `[AUTH-DEBUG] ${new Date().toISOString()} User ID: ${user._id}, Role: ${user.role}, Required: ${requiredPermission}, Has: ${JSON.stringify(userPermissions)}\n`;

            try {
                fs.appendFileSync(path.join(__dirname, '../../debug_auth.log'), logLine);
            } catch (err) {
                console.error("Failed to write debug log", err);
            }

            console.log(logLine.trim());
            return response.status(403).json({
                message: `Forbidden: Insufficient Permissions. You have role '${user.role}' which lacks '${requiredPermission}'.`
            });
        }
        next();
    }
};

module.exports = authorize;
