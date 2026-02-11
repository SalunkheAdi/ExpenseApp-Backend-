const Group = require('../model/group');

const groupDao = {

    createdGroup: async (data) => {
        const newGroup = new Group(data);
        return await newGroup.save();
    },

    updateGroup: async (data) => {
        const { groupId, name, description, thumbnail, adminEmail, paymentStatus } = data;
        return await Group.findByIdAndUpdate(
            groupId,
            { name, description, thumbnail, adminEmail, paymentStatus },
            { new: true }
        );
    },

    addMembers: async (groupId, ...membersEmail) => {
        return await Group.findByIdAndUpdate(
            groupId,
            { $addToSet: { membersEmail: { $each: membersEmail } } },
            { new: true }
        );
    },

    removeMembers: async (groupId, ...membersEmail) => {
        return await Group.findByIdAndUpdate(
            groupId,
            { $pull: { membersEmail: { $in: membersEmail } } },
            { new: true }
        );
    },

    getGroupByEmail: async (email) => {
        return await Group.find({ membersEmail: email });
    },

    getGroupByStatus: async (status) => {
        // Take email as the input, then filter groups by email
        // Check in membersEmail field.

        return await Group.find({ "paymentStatus.isPaid": status });
    },

    /**
     * Returns audit/settlement information
     */
    getAuditLog: async (groupId) => {
        return await Group.findById(groupId).select({
            paymentStatus: 1,
            _id: 0
        });
    },

    getGroupById: async (groupId) => {
        return await Group.findById(groupId);
    },

    // Default sorting order of createdAt is descending order (-1)
    getGroupsPaginated: async (email, limit, skip, sortOptions = { createdAt: -1 }) => {
        const [groups, totalCount] = await Promise.all([
            //find groups with given email 
            //sort tem to preserve order across
            //pagination request, and then perform
            //skip and limit to get results of desired page
            Group.find({ membersEmail: email })
                .sort(sortOptions)
                .skip(skip)
                .limit(limit),
            //Count how many records are there in the collection
            //with the given email
            Group.countDocuments({ membersEmail: email }),
        ]);
        return { groups, totalCount };
    },
    settleGroup: async (groupId) => {
        return await Group.findByIdAndUpdate(
            groupId,
            {
                isSettled: true,
                lastSettledAt: new Date(),
                "paymentStatus.isPaid": true
            },
            { new: true }
        );
    },
    unsettleGroup: async (groupId) => {
        return await Group.findByIdAndUpdate(
            groupId,
            { isSettled: false },
            { new: true }
        );
    }
};

module.exports = groupDao;