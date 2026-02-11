const Expense = require('../model/Expense');

const expenseDao = {
    createExpense: async (data) => {
        const newExpense = new Expense(data);
        return await newExpense.save();
    },

    getExpensesByGroupId: async (groupId, sinceDate = null) => {
        const query = { groupId };
        if (sinceDate) {
            query.date = { $gt: sinceDate };
        }
        return await Expense.find(query)
            .populate('paidBy', 'name email')
            .populate('splits.user', 'name email')
            .sort({ date: -1 });
    }
};

module.exports = expenseDao;
