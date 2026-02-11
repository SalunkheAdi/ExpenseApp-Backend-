const expenseDao = require('../dao/expenseDao');
const groupDao = require('../dao/groupDao');
const userDao = require('../dao/userDao');

const expenseController = {
    addExpense: async (request, response) => {
        try {
            console.log("[EXPENSE-ADD-DEBUG] Full request body:", JSON.stringify(request.body, null, 2));
            const { title, amount, groupId, isUnequal, splits: providedSplits, paidBy: providedPaidBy } = request.body;

            console.log("[EXPENSE-ADD-DEBUG] providedPaidBy:", providedPaidBy);
            console.log("[EXPENSE-ADD-DEBUG] current user ID:", request.user.userId);

            const paidBy = (providedPaidBy && providedPaidBy.trim() !== "") ? providedPaidBy : request.user.userId;
            console.log("[EXPENSE-ADD-DEBUG] Final paidBy being used:", paidBy);

            if (paidBy === request.user.userId && providedPaidBy !== request.user.userId) {
                console.log("[EXPENSE-ADD-DEBUG] WARNING: Defaulting to current user ID because providedPaidBy was empty or invalid.");
            }

            // 1. Get Group Details
            const group = await groupDao.getGroupById(groupId);
            if (!group) {
                return response.status(404).json({ message: "Group not found" });
            }

            if (group.isSettled) {
                return response.status(400).json({ message: "Group is already settled. No more expenses can be added." });
            }

            let finalSplits = [];

            if (isUnequal) {
                // Validate unequal splits sum up to amount
                const sum = providedSplits.reduce((acc, s) => acc + Number(s.amount), 0);
                if (Math.abs(sum - amount) > 0.01) {
                    return response.status(400).json({ message: "Sum of splits must equal total amount" });
                }
                finalSplits = providedSplits.map(s => ({ user: s.user, amount: s.amount }));
            } else {
                // Equal split among ALL group members (emails)
                const uniqueEmails = [...new Set(group.membersEmail)];
                const totalMemberCount = uniqueEmails.length;
                if (totalMemberCount === 0) {
                    return response.status(400).json({ message: "Group has no members to split with" });
                }
                const share = amount / totalMemberCount;

                // Track debt only for registered users
                const memberUsers = await userDao.findUsersByEmails(uniqueEmails);
                finalSplits = memberUsers.map(user => ({ user: user._id, amount: share }));
            }

            // 3. Create Expense
            const newExpense = await expenseDao.createExpense({
                title,
                amount,
                groupId,
                paidBy,
                splits: finalSplits
            });

            // 4. Auto-unsettle group if it was settled
            if (group.isSettled) {
                await groupDao.unsettleGroup(groupId);
            }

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
            const group = await groupDao.getGroupById(groupId);
            // Only show expenses since last settlement to keep UI consistent with balance
            const expenses = await expenseDao.getExpensesByGroupId(groupId, group?.lastSettledAt);
            return response.status(200).json(expenses);
        } catch (error) {
            console.log(error);
            return response.status(500).json({ message: "Internal server error" });
        }
    },

    getGroupSummary: async (request, response) => {
        try {
            const { groupId } = request.params;
            const group = await groupDao.getGroupById(groupId);
            if (!group) {
                return response.status(404).json({ message: "Group not found" });
            }

            const expenses = await expenseDao.getExpensesByGroupId(groupId, group.lastSettledAt);
            console.log(`[SUMMARY-DEBUG] Found ${expenses.length} expenses since ${group.lastSettledAt || 'inception'}`);

            // Deduplicate emails for accurate split calculation
            const uniqueEmails = [...new Set(group.membersEmail)];
            const memberUsers = await userDao.findUsersByEmails(uniqueEmails);
            console.log(`[SUMMARY-DEBUG] Group members: ${uniqueEmails.join(', ')}`);

            // Initialize balances
            const balances = {};
            memberUsers.forEach(user => {
                balances[user._id.toString()] = {
                    id: user._id,
                    name: user.name,
                    email: user.email,
                    totalPaid: 0,
                    totalShare: 0
                };
            });

            // Calculate totals
            expenses.forEach(expense => {
                const payerId = expense.paidBy._id.toString();
                if (balances[payerId]) {
                    balances[payerId].totalPaid += expense.amount;
                }

                expense.splits.forEach(split => {
                    const userId = split.user._id.toString();
                    if (balances[userId]) {
                        balances[userId].totalShare += split.amount;
                    }
                });
            });

            // Final net balance calculation: Share - Paid
            // Positive = Owes (Debt), Negative = Overpaid (Credit)
            const resultBalances = Object.values(balances).map(b => ({
                id: b.id,
                name: b.name,
                email: b.email,
                totalPaid: b.totalPaid,
                totalShare: b.totalShare,
                netBalance: b.totalShare - b.totalPaid
            }));

            const totalExpense = expenses.reduce((acc, e) => acc + e.amount, 0);
            console.log(`[SUMMARY-DEBUG] Total Expense: ${totalExpense}`);
            console.log(`[SUMMARY-DEBUG] Balances: ${JSON.stringify(resultBalances)}`);

            return response.status(200).json({
                isSettled: group.isSettled,
                totalExpense,
                balances: resultBalances
            });
        } catch (error) {
            console.log(error);
            return response.status(500).json({ message: "Internal server error" });
        }
    },

    settleGroup: async (request, response) => {
        try {
            const { groupId } = request.params;
            const updatedGroup = await groupDao.settleGroup(groupId);
            return response.status(200).json({
                message: "Group settled successfully",
                group: updatedGroup
            });
        } catch (error) {
            console.log(error);
            return response.status(500).json({ message: "Internal server error" });
        }
    }
};

module.exports = expenseController;
