const groupDao = require("../dao/groupDao");
const userDao = require("../dao/userDao");

const groupController = {

    create: async (request, response) => {
        try {
            const user = request.user;
            const { name, description, membersEmail, thumbnail } = request.body;

            const userInfo = await userDao.findByEmail(user.email);
            console.log(`[GROUP-CREATE-DEBUG] Request user email from JWT: ${user.email}`);
            console.log(`[GROUP-CREATE-DEBUG] User info from DB: ${userInfo ? userInfo.email : 'NOT FOUND'}`);

            if (!userInfo) {
                console.log(`[GROUP-CREATE-DEBUG] ERROR: User not found in DB for email ${user.email}`);
                return response.status(404).json({ message: "User not found" });
            }

            console.log(`[GROUP-CREATE-DEBUG] User credits: ${userInfo.credits}`);

            // This is to ensure backward compatibility for already created users
            // not having credits attribute.
            if (userInfo.credits === undefined) {
                userInfo.credits = 1;
            }
            if (Number(userInfo.credits) === 0) {
                return response.status(400).json({
                    message: 'You do not have enough credits to perform this operation'
                });
            }

            let allMembers = [user.email];
            if (membersEmail && Array.isArray(membersEmail)) {
                allMembers = [...new Set([...allMembers, ...membersEmail])];
            }

            const newGroup = await groupDao.createdGroup({
                name,
                description,
                adminEmail: user.email,
                membersEmail: allMembers,
                thumbnail,
                paymentStatus: {
                    amount: 0,
                    currency: 'INR',
                    date: Date.now(),
                    isPaid: false
                }
            });

            userInfo.credits -= 1;
            await userInfo.save();

            console.log(`[GROUP-CREATE-DEBUG] SUCCESS: Group created with ID ${newGroup._id}. Remaining credits: ${userInfo.credits}`);

            response.status(201).json({
                message: 'Group created successfully',
                groupId: newGroup._id
            });

        } catch (error) {
            console.log(error);
            return response.status(500).json({ message: "Internal server error" });
        }
    },

    update: async (request, response) => {
        try {
            const group = await groupDao.updateGroup(request.body);
            return response.status(200).json(group);
        } catch (error) {
            console.log(error);
            return response.status(500).json({ message: "Internal server error" });
        }
    },

    addMembers: async (request, response) => {
        try {
            const { groupId, membersEmail } = request.body;
            const group = await groupDao.addMembers(groupId, ...membersEmail);
            return response.status(200).json(group);
        } catch (error) {
            console.log(error);
            return response.status(500).json({ message: "Internal server error" });
        }
    },

    removeMembers: async (request, response) => {
        try {
            const { groupId, membersEmail } = request.body;
            const group = await groupDao.removeMembers(groupId, ...membersEmail);
            return response.status(200).json(group);
        } catch (error) {
            console.log(error);
            return response.status(500).json({ message: "Internal server error" });
        }
    },
    getGroupsByUser: async (request, response) => {
        try {
            const email = request.user.email;
            const page = parseInt(request.query.page) || 1;
            const limit = parseInt(request.query.limit) || 10;
            const skip = (page - 1) * limit;

            const sortBy = request.query.sortBy || 'newest';
            let sortOptions = { createdAt: -1 };

            if (sortBy === 'oldest') {
                sortOptions = { createdAt: 1 };
            }

            const { groups, totalCount } = await groupDao.getGroupsPaginated(email, limit, skip, sortOptions);

            response.status(200).json({
                groups: groups,
                pagination: {
                    totalItems: totalCount,
                    totalPages: Math.ceil(totalCount / limit),
                    currentPage: page,
                    itemsPerPage: limit
                }
            });
        } catch (error) {
            response.status(500).json({ message: "Error fetching groups" });
        }
    },

    getGroupByEmail: async (request, response) => {
        try {
            const { email } = request.params;
            const groups = await groupDao.getGroupByEmail(email);
            return response.status(200).json(groups);
        } catch (error) {
            console.log(error);
            return response.status(500).json({ message: "Internal server error" });
        }
    },

    getGroupsByPaymentStatus: async (request, response) => {
        try {
            const { status } = request.params;
            const groups = await groupDao.getGroupByStatus(status === 'true');
            return response.status(200).json(groups);
        } catch (error) {
            console.log(error);
            return response.status(500).json({ message: "Internal server error" });
        }
    },

    getAudit: async (request, response) => {
        try {
            const { groupId } = request.params;
            const auditLog = await groupDao.getAuditLog(groupId);
            return response.status(200).json(auditLog);
        } catch (error) {
            console.log(error);
            return response.status(500).json({ message: "Internal server error" });
        }
    },

    getGroupById: async (request, response) => {
        try {
            const { groupId } = request.params;
            const group = await groupDao.getGroupById(groupId);
            if (!group) {
                return response.status(404).json({ message: "Group not found" });
            }
            return response.status(200).json(group);
        } catch (error) {
            console.log(error);
            return response.status(500).json({ message: "Internal server error" });
        }
    },

    getGroupMembers: async (request, response) => {
        try {
            const { groupId } = request.params;
            const group = await groupDao.getGroupById(groupId);
            if (!group) {
                return response.status(404).json({ message: "Group not found" });
            }

            // Assuming group.membersEmail is an array of emails
            if (!group.membersEmail || group.membersEmail.length === 0) {
                return response.status(200).json({ members: [] });
            }

            const usersDao = require('../dao/userDao');
            const members = await usersDao.findUsersByEmails(group.membersEmail);

            // Map to safe objects (hide passwords etc if not already handled by DAO)
            // findUsersByEmails typically returns full objects, but we can rely on frontend or filter here preferably
            const safeMembers = members.map(m => ({
                userId: m._id,
                name: m.name,
                email: m.email,
                role: m.role
            }));

            return response.status(200).json({ members: safeMembers });

        } catch (error) {
            console.error("Error fetching group members:", error);
            return response.status(500).json({ message: "Internal server error" });
        }
    }
};

module.exports = groupController;