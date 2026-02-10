const expenseDao = require('../dao/expenseDao');
const groupDao = require('../dao/groupdao');
const userDao = require('../dao/userdao');

const expenseController = {
    addExpense: async (request, response) => {
        try {
            const { title, amount, groupId } = request.body;
            const paidBy = request.user.userId;

            // 1. Get Group Details to find members
            const group = await groupDao.getGroupById(groupId);
            if (!group) {
                return response.status(404).json({ message: "Group not found" });
            }

            // 2. Find all users in the group to split the expense
            const memberUsers = await userDao.findUsersByEmails(group.membersEmail);
            const splitBetween = memberUsers.map(user => user._id);

            // 3. Create Expense
            const newExpense = await expenseDao.createExpense({
                title,
                amount,
                groupId,
                paidBy,
                splitBetween
            });

            return response.status(201).json({
                message: "Expense added successfully",
                expense: newExpense
            });

        } catch (error) {
            console.log(error);
            return response.status(500).json({ message: "Internal server error" });
        }
    },

    getGroupExpenses: async (request, response) => {
        try {
            const { groupId } = request.params;
            const expenses = await expenseDao.getExpensesByGroupId(groupId);
            return response.status(200).json(expenses);
        } catch (error) {
            console.log(error);
            return response.status(500).json({ message: "Internal server error" });
        }
    }
};

module.exports = expenseController;
