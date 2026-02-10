const Expense = require('../model/Expense');

const expenseDao = {
    createExpense: async (data) => {
        const newExpense = new Expense(data);
        return await newExpense.save();
    },

    getExpensesByGroupId: async (groupId) => {
        return await Expense.find({ groupId })
            .populate('paidBy', 'name email')
            .populate('splitBetween', 'name email')
            .sort({ date: -1 });
    }
};

module.exports = expenseDao;
