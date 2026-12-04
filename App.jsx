import React, { useState, useEffect, useMemo } from 'react';
import {
  Users, Plus, ArrowRight, CheckCircle2, Trash2, Edit3,
  LogOut, Copy, Check, Filter, Receipt, Wallet, UserPlus
} from 'lucide-react';

const STORAGE_KEY = 'expense_splitter_v1_data';

const CATEGORIES = ['Food', 'Rent', 'Travel', 'Utilities', 'Groceries', 'Other'];

const toPaisa = (amount) => Math.round(Number(amount || 0) * 100);
const formatPKR = (paisa) => {
  const abs = Math.abs(paisa) / 100;
  return `PKR ${abs.toLocaleString('en-PK', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
};

function splitEqually(totalPaisa, memberIds) {
  const count = memberIds.length;
  if (count === 0) return [];
  const base = Math.floor(totalPaisa / count);
  const remainder = totalPaisa - base * count;
  const sorted = [...memberIds].sort();
  return sorted.map((userId, index) => ({
    userId,
    amountPaisa: base + (index < remainder ? 1 : 0),
  }));
}

function calculateBalances(members, expenses, settlements) {
  const net = {};
  members.forEach((m) => {
    net[m.id] = 0;
  });

  expenses.forEach((exp) => {
    if (net[exp.paidBy] !== undefined) {
      net[exp.paidBy] += exp.amountPaisa;
    }
    exp.splits.forEach((s) => {
      if (net[s.userId] !== undefined) {
        net[s.userId] -= s.amountPaisa;
      }
    });
  });

  settlements.forEach((set) => {
    if (net[set.fromUserId] !== undefined) {
      net[set.fromUserId] += set.amountPaisa;
    }
    if (net[set.toUserId] !== undefined) {
      net[set.toUserId] -= set.amountPaisa;
    }
  });

  return net;
}

function simplifyDebts(netBalances) {
  const debtors = [];
  const creditors = [];

  Object.entries(netBalances).forEach(([userId, balance]) => {
    if (balance < 0) debtors.push({ userId, amount: -balance });
    else if (balance > 0) creditors.push({ userId, amount: balance });
  });

  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const transactions = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const payAmount = Math.min(debtors[i].amount, creditors[j].amount);
    if (payAmount > 0) {
      transactions.push({
        from: debtors[i].userId,
        to: creditors[j].userId,
        amountPaisa: payAmount,
      });
    }
    debtors[i].amount -= payAmount;
    creditors[j].amount -= payAmount;

    if (debtors[i].amount === 0) i++;
    if (creditors[j].amount === 0) j++;
  }

  return transactions;
}

function getDemoData() {
  const users = [
    { id: 'u1', name: 'Ali Khan', email: 'ali@example.com', password: 'password123' },
    { id: 'u2', name: 'Sara Ahmed', email: 'sara@example.com', password: 'password123' },
    { id: 'u3', name: 'Usman Tariq', email: 'usman@example.com', password: 'password123' },
  ];

  const groups = [
    {
      id: 'g1',
      name: 'Murree Trip',
      inviteCode: 'MURREE26',
      memberIds: ['u1', 'u2', 'u3'],
    },
    {
      id: 'g2',
      name: 'Hostel Room 12',
      inviteCode: 'ROOM12',
      memberIds: ['u1', 'u3'],
    },
  ];

  const expenses = [
    {
      id: 'e1',
      groupId: 'g1',
      description: 'Hotel Booking',
      amountPaisa: 900000,
      date: '2026-11-28',
      category: 'Rent',
      paidBy: 'u1',
      splitType: 'equal',
      splits: [
        { userId: 'u1', amountPaisa: 300000 },
        { userId: 'u2', amountPaisa: 300000 },
        { userId: 'u3', amountPaisa: 300000 },
      ],
    },
    {
      id: 'e2',
      groupId: 'g1',
      description: 'Motorway Fuel',
      amountPaisa: 300000,
      date: '2026-11-29',
      category: 'Travel',
      paidBy: 'u2',
      splitType: 'equal',
      splits: [
        { userId: 'u1', amountPaisa: 100000 },
        { userId: 'u2', amountPaisa: 100000 },
        { userId: 'u3', amountPaisa: 100000 },
      ],
    },
  ];

  return { users, groups, expenses, settlements: [] };
}

export default function App() {
  const [data, setData] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return getDemoData();
  });

  const [currentUserId, setCurrentUserId] = useState(() => {
    return localStorage.getItem('expense_splitter_user') || null;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  useEffect(() => {
    if (currentUserId) localStorage.setItem('expense_splitter_user', currentUserId);
    else localStorage.removeItem('expense_splitter_user');
  }, [currentUserId]);

  const currentUser = data.users.find((u) => u.id === currentUserId) || null;

  // Auth states
  const [isSignup, setIsSignup] = useState(false);
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // Dashboard states
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [activeTab, setActiveTab] = useState('balances');
  const [newGroupName, setNewGroupName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  // Expense form states
  const [editingExpenseId, setEditingExpenseId] = useState(null);
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState('Food');
  const [paidBy, setPaidBy] = useState('');
  const [splitType, setSplitType] = useState('equal');
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [customSplits, setCustomSplits] = useState({});
  const [formError, setFormError] = useState('');

  // Settle up form
  const [settleFrom, setSettleFrom] = useState('');
  const [settleTo, setSettleTo] = useState('');
  const [settleAmount, setSettleAmount] = useState('');

  // History filters
  const [filterMember, setFilterMember] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterDate, setFilterDate] = useState('');

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3000);
  };

  const userGroups = useMemo(() => {
    if (!currentUser) return [];
    return data.groups.filter((g) => g.memberIds.includes(currentUser.id));
  }, [data.groups, currentUser]);

  useEffect(() => {
    if (userGroups.length > 0 && !userGroups.some((g) => g.id === selectedGroupId)) {
      setSelectedGroupId(userGroups[0].id);
    } else if (userGroups.length === 0) {
      setSelectedGroupId('');
    }
  }, [userGroups, selectedGroupId]);

  const activeGroup = userGroups.find((g) => g.id === selectedGroupId) || null;

  const groupMembers = useMemo(() => {
    if (!activeGroup) return [];
    return activeGroup.memberIds
      .map((id) => data.users.find((u) => u.id === id))
      .filter(Boolean);
  }, [activeGroup, data.users]);

  useEffect(() => {
    if (activeGroup && currentUser) {
      setPaidBy(currentUser.id);
      setSelectedMembers(activeGroup.memberIds);
      const initialCustom = {};
      activeGroup.memberIds.forEach((id) => {
        initialCustom[id] = '';
      });
      setCustomSplits(initialCustom);
      setSettleFrom(currentUser.id);
      const other = activeGroup.memberIds.find((id) => id !== currentUser.id) || currentUser.id;
      setSettleTo(other);
    }
  }, [activeGroup?.id, currentUser?.id]);

  const groupExpenses = useMemo(
    () => data.expenses.filter((e) => e.groupId === selectedGroupId),
    [data.expenses, selectedGroupId]
  );

  const groupSettlements = useMemo(
    () => data.settlements.filter((s) => s.groupId === selectedGroupId),
    [data.settlements, selectedGroupId]
  );

  const netBalances = useMemo(
    () => calculateBalances(groupMembers, groupExpenses, groupSettlements),
    [groupMembers, groupExpenses, groupSettlements]
  );

  const simplifiedPayments = useMemo(
    () => simplifyDebts(netBalances),
    [netBalances]
  );

  const getUserName = (id) => data.users.find((u) => u.id === id)?.name || 'Unknown';

  // Auth handlers
  const handleAuthSubmit = (e) => {
    e.preventDefault();
    setAuthError('');
    const emailClean = authEmail.trim().toLowerCase();

    if (isSignup) {
      if (!authName.trim() || !emailClean || !authPassword) {
        setAuthError('Please fill in all fields.');
        return;
      }
      if (data.users.some((u) => u.email.toLowerCase() === emailClean)) {
        setAuthError('An account with this email already exists.');
        return;
      }
      const newUser = {
        id: 'u_' + Date.now(),
        name: authName.trim(),
        email: emailClean,
        password: authPassword,
      };
      setData((prev) => ({ ...prev, users: [...prev.users, newUser] }));
      setCurrentUserId(newUser.id);
    } else {
      const found = data.users.find(
        (u) => u.email.toLowerCase() === emailClean && u.password === authPassword
      );
      if (!found) {
        setAuthError('Invalid email or password.');
        return;
      }
      setCurrentUserId(found.id);
    }
  };

  const handleDemoLogin = () => {
    if (!data.users.some((u) => u.id === 'u1')) {
      setData(getDemoData());
    }
    setCurrentUserId('u1');
  };

  // Group handlers
  const handleCreateGroup = (e) => {
    e.preventDefault();
    if (!newGroupName.trim() || !currentUser) return;
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    const newGroup = {
      id: 'g_' + Date.now(),
      name: newGroupName.trim(),
      inviteCode: code,
      memberIds: [currentUser.id],
    };
    setData((prev) => ({ ...prev, groups: [...prev.groups, newGroup] }));
    setSelectedGroupId(newGroup.id);
    setNewGroupName('');
    showToast(`Group "${newGroup.name}" created!`);
  };

  const handleAddMemberByEmail = (e) => {
    e.preventDefault();
    if (!activeGroup || !inviteEmail.trim()) return;
    const emailClean = inviteEmail.trim().toLowerCase();
    let user = data.users.find((u) => u.email.toLowerCase() === emailClean);

    if (!user) {
      const derivedName = emailClean.split('@')[0].replace(/[._]/g, ' ');
      const capitalized = derivedName.replace(/\w/g, (c) => c.toUpperCase());
      user = {
        id: 'u_' + Date.now(),
        name: capitalized,
        email: emailClean,
        password: 'password123',
      };
      setData((prev) => ({ ...prev, users: [...prev.users, user] }));
    }

    if (activeGroup.memberIds.includes(user.id)) {
      showToast('Member is already in this group.');
      setInviteEmail('');
      return;
    }

    setData((prev) => ({
      ...prev,
      groups: prev.groups.map((g) =>
        g.id === activeGroup.id ? { ...g, memberIds: [...g.memberIds, user.id] } : g
      ),
    }));
    setInviteEmail('');
    showToast(`${user.name} added to group!`);
  };

  const handleJoinByCode = (e) => {
    e.preventDefault();
    if (!joinCodeInput.trim() || !currentUser) return;
    const target = data.groups.find(
      (g) => g.inviteCode.toUpperCase() === joinCodeInput.trim().toUpperCase()
    );
    if (!target) {
      showToast('Invalid invite code.');
      return;
    }
    if (!target.memberIds.includes(currentUser.id)) {
      setData((prev) => ({
        ...prev,
        groups: prev.groups.map((g) =>
          g.id === target.id ? { ...g, memberIds: [...g.memberIds, currentUser.id] } : g
        ),
      }));
    }
    setSelectedGroupId(target.id);
    setJoinCodeInput('');
    showToast(`Joined "${target.name}"!`);
  };

  // Expense handlers
  const resetExpenseForm = () => {
    setEditingExpenseId(null);
    setDesc('');
    setAmount('');
    setDate(new Date().toISOString().slice(0, 10));
    setCategory('Food');
    if (currentUser) setPaidBy(currentUser.id);
    if (activeGroup) setSelectedMembers(activeGroup.memberIds);
    setSplitType('equal');
    setCustomSplits({});
    setFormError('');
  };

  const handleSaveExpense = (e) => {
    e.preventDefault();
    setFormError('');

    const totalPaisa = toPaisa(amount);
    if (!desc.trim()) {
      setFormError('Please enter a description.');
      return;
    }
    if (totalPaisa <= 0) {
      setFormError('Amount must be greater than 0.');
      return;
    }

    let splits = [];
    if (splitType === 'equal') {
      if (selectedMembers.length === 0) {
        setFormError('Select at least one member to split with.');
        return;
      }
      splits = splitEqually(totalPaisa, selectedMembers);
    } else {
      let sumPaisa = 0;
      groupMembers.forEach((m) => {
        const valPaisa = toPaisa(customSplits[m.id]);
        if (valPaisa < 0) return;
        sumPaisa += valPaisa;
        if (valPaisa > 0) {
          splits.push({ userId: m.id, amountPaisa: valPaisa });
        }
      });

      if (sumPaisa !== totalPaisa) {
        setFormError(
          `Custom split total (${formatPKR(sumPaisa)}) must equal expense total (${formatPKR(totalPaisa)}).`
        );
        return;
      }
    }

    if (editingExpenseId) {
      setData((prev) => ({
        ...prev,
        expenses: prev.expenses.map((exp) =>
          exp.id === editingExpenseId
            ? {
                ...exp,
                description: desc.trim(),
                amountPaisa: totalPaisa,
                date,
                category,
                paidBy,
                splitType,
                splits,
              }
            : exp
        ),
      }));
      showToast('Expense updated!');
    } else {
      const newExp = {
        id: 'e_' + Date.now(),
        groupId: activeGroup.id,
        description: desc.trim(),
        amountPaisa: totalPaisa,
        date,
        category,
        paidBy,
        splitType,
        splits,
      };
      setData((prev) => ({ ...prev, expenses: [newExp, ...prev.expenses] }));
      showToast('Expense added!');
    }

    resetExpenseForm();
    setActiveTab('balances');
  };

  const handleEditExpense = (exp) => {
    setEditingExpenseId(exp.id);
    setDesc(exp.description);
    setAmount((exp.amountPaisa / 100).toString());
    setDate(exp.date);
    setCategory(exp.category);
    setPaidBy(exp.paidBy);
    setSplitType(exp.splitType);
    if (exp.splitType === 'equal') {
      setSelectedMembers(exp.splits.map((s) => s.userId));
    } else {
      const map = {};
      exp.splits.forEach((s) => {
        map[s.userId] = (s.amountPaisa / 100).toString();
      });
      setCustomSplits(map);
    }
    setActiveTab('add');
  };

  const handleDeleteExpense = (id) => {
    setData((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
    }));
    showToast('Expense deleted.');
  };

  // Settle up handlers
  const handleQuickSettle = (from, to, amountPaisa) => {
    const newSettlement = {
      id: 's_' + Date.now(),
      groupId: activeGroup.id,
      fromUserId: from,
      toUserId: to,
      amountPaisa,
      date: new Date().toISOString().slice(0, 10),
    };
    setData((prev) => ({
      ...prev,
      settlements: [newSettlement, ...prev.settlements],
    }));
    showToast('Payment recorded!');
  };

  const handleManualSettle = (e) => {
    e.preventDefault();
    const paisa = toPaisa(settleAmount);
    if (!settleFrom || !settleTo || settleFrom === settleTo || paisa <= 0) {
      showToast('Please select two different members and a valid amount.');
      return;
    }
    handleQuickSettle(settleFrom, settleTo, paisa);
    setSettleAmount('');
  };

  // Filtered history
  const filteredExpenses = groupExpenses.filter((exp) => {
    if (filterCategory !== 'all' && exp.category !== filterCategory) return false;
    if (filterDate && exp.date !== filterDate) return false;
    if (filterMember !== 'all') {
      const involved =
        exp.paidBy === filterMember || exp.splits.some((s) => s.userId === filterMember);
      if (!involved) return false;
    }
    return true;
  });

  const filteredSettlements = groupSettlements.filter((set) => {
    if (filterCategory !== 'all') return false;
    if (filterDate && set.date !== filterDate) return false;
    if (filterMember !== 'all') {
      if (set.fromUserId !== filterMember && set.toUserId !== filterMember) return false;
    }
    return true;
  });

  // Login / Signup Screen
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center gap-2 mb-2">
            <div className="p-2 bg-emerald-600 text-white rounded-lg">
              <Wallet className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Expense Splitter</h1>
          </div>
          <p className="text-sm text-slate-500 mb-6">
            Track shared hostel, trip, and group expenses easily.
          </p>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {isSignup && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  placeholder="e.g. Ali Khan"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-600"
                />
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="ali@example.com"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
              <input
                type="password"
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-600"
              />
            </div>

            {authError && <p className="text-xs text-red-600 font-medium">{authError}</p>}

            <button
              type="submit"
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg text-sm transition"
            >
              {isSignup ? 'Create Account' : 'Log In'}
            </button>
          </form>

          <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
            <button
              type="button"
              onClick={handleDemoLogin}
              className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg text-sm transition"
            >
              Use Demo Account (Ali - Murree Trip)
            </button>
            <p className="text-center text-xs text-slate-500">
              {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
              <button
                type="button"
                onClick={() => {
                  setIsSignup(!isSignup);
                  setAuthError('');
                }}
                className="text-emerald-600 font-semibold hover:underline"
              >
                {isSignup ? 'Log In' : 'Sign Up'}
              </button>
            </p>
          </div>
        </div>
      </div>
    );
  }

  const customSumPaisa = groupMembers.reduce(
    (acc, m) => acc + toPaisa(customSplits[m.id]),
    0
  );
  const totalInputPaisa = toPaisa(amount);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-emerald-600 text-white rounded-lg">
              <Wallet className="w-4 h-4" />
            </div>
            <span className="font-bold text-slate-900">Expense Splitter</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-600 hidden sm:inline">
              Hi, <strong>{currentUser.name}</strong>
            </span>
            <button
              onClick={() => setCurrentUserId(null)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-red-600 bg-slate-100 hover:bg-red-50 rounded-lg transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      {toastMsg && (
        <div className="fixed bottom-4 right-4 bg-slate-900 text-white text-sm px-4 py-2.5 rounded-lg shadow-lg z-50">
          {toastMsg}
        </div>
      )}

      <main className="max-w-5xl mx-auto px-4 py-6 grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Left Sidebar: Groups */}
        <aside className="md:col-span-1 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" /> Your Groups
            </h2>

            <div className="space-y-1.5 mb-4">
              {userGroups.map((g) => (
                <button
                  key={g.id}
                  onClick={() => {
                    setSelectedGroupId(g.id);
                    resetExpenseForm();
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition ${
                    g.id === selectedGroupId
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <div>{g.name}</div>
                  <div className="text-xs text-slate-400 font-normal">
                    {g.memberIds.length} members
                  </div>
                </button>
              ))}
              {userGroups.length === 0 && (
                <p className="text-xs text-slate-400">No groups yet. Create one below.</p>
              )}
            </div>

            <form onSubmit={handleCreateGroup} className="space-y-2 pt-3 border-t border-slate-100">
              <input
                type="text"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="New group name..."
                className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-600"
              />
              <button
                type="submit"
                className="w-full py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-lg flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Create Group
              </button>
            </form>
          </div>

          {/* Join by Invite Code */}
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Join via Invite Code
            </h3>
            <form onSubmit={handleJoinByCode} className="flex gap-1.5">
              <input
                type="text"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value)}
                placeholder="e.g. MURREE26"
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg uppercase focus:outline-none focus:border-emerald-600"
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-medium rounded-lg hover:bg-emerald-700"
              >
                Join
              </button>
            </form>
          </div>
        </aside>

        {/* Main Content Area */}
        <section className="md:col-span-3 space-y-5">
          {!activeGroup ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
              <p className="text-slate-500 text-sm">
                Create a group or join one using an invite code to get started.
              </p>
            </div>
          ) : (
            <>
              {/* Group Header & Invite */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <h1 className="text-lg font-bold text-slate-900">{activeGroup.name}</h1>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Members: {groupMembers.map((m) => m.name).join(', ')}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs bg-slate-100 text-slate-600 px-2.5 py-1.5 rounded-lg font-mono">
                      Code: {activeGroup.inviteCode}
                    </span>
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(
                          `${window.location.origin}?join=${activeGroup.inviteCode}`
                        );
                        setCopiedCode(true);
                        setTimeout(() => setCopiedCode(false), 2000);
                        showToast('Shareable invite link copied!');
                      }}
                      className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg"
                    >
                      {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      Share Link
                    </button>
                  </div>
                </div>

                {/* Add Member by Email */}
                <form onSubmit={handleAddMemberByEmail} className="mt-3 flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <UserPlus className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="email"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="Add friend by email (e.g. hamza@example.com)..."
                      className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white text-sm font-medium rounded-lg"
                  >
                    Add Member
                  </button>
                </form>
              </div>

              {/* Navigation Tabs */}
              <div className="flex gap-2 border-b border-slate-200">
                <button
                  onClick={() => setActiveTab('balances')}
                  className={`px-4 py-2 text-sm font-medium border-b-2 transition ${
                    activeTab === 'balances'
                      ? 'border-emerald-600 text-emerald-700'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Balances & Settle Up
                </button>
                <button
                  onClick={() => {
                    if (activeTab !== 'add') resetExpenseForm();
                    setActiveTab('add');
                  }}
                  className={`px-4 py-2 text-sm font-medium border-b-2 transition ${
                    activeTab === 'add'
                      ? 'border-emerald-600 text-emerald-700'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {editingExpenseId ? 'Edit Expense' : '+ Add Expense'}
                </button>
                <button
                  onClick={() => setActiveTab('history')}
                  className={`px-4 py-2 text-sm font-medium border-b-2 transition ${
                    activeTab === 'history'
                      ? 'border-emerald-600 text-emerald-700'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  History ({groupExpenses.length + groupSettlements.length})
                </button>
              </div>

              {/* TAB 1: BALANCES & SETTLE UP */}
              {activeTab === 'balances' && (
                <div className="space-y-5">
                  {/* Member Net Balances */}
                  <div className="bg-white rounded-xl border border-slate-200 p-5">
                    <h2 className="text-sm font-bold text-slate-900 mb-3">Member Net Balances</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {groupMembers.map((m) => {
                        const bal = netBalances[m.id] || 0;
                        return (
                          <div
                            key={m.id}
                            className="p-3 rounded-lg border border-slate-200 bg-slate-50/60"
                          >
                            <div className="text-sm font-semibold text-slate-800">{m.name}</div>
                            {bal > 0 && (
                              <div className="text-xs font-medium text-emerald-600 mt-1">
                                Gets back {formatPKR(bal)}
                              </div>
                            )}
                            {bal < 0 && (
                              <div className="text-xs font-medium text-red-600 mt-1">
                                Owes {formatPKR(bal)}
                              </div>
                            )}
                            {bal === 0 && (
                              <div className="text-xs text-slate-400 mt-1">Settled up</div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Simplified Payments List */}
                  <div className="bg-white rounded-xl border border-slate-200 p-5">
                    <h2 className="text-sm font-bold text-slate-900 mb-1">
                      Suggested Payments (Simplified)
                    </h2>
                    <p className="text-xs text-slate-500 mb-4">
                      Minimum transactions required to settle everyone&apos;s balances.
                    </p>

                    {simplifiedPayments.length === 0 ? (
                      <div className="p-4 bg-emerald-50 text-emerald-700 rounded-lg text-sm flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4" /> Everyone is completely settled up!
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {simplifiedPayments.map((tx, idx) => (
                          <div
                            key={idx}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 bg-slate-50"
                          >
                            <div className="flex items-center gap-2 text-sm">
                              <span className="font-semibold text-red-600">
                                {getUserName(tx.from)}
                              </span>
                              <span className="text-slate-400">pays</span>
                              <span className="font-semibold text-emerald-700">
                                {getUserName(tx.to)}
                              </span>
                              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                              <span className="font-bold text-slate-900">
                                {formatPKR(tx.amountPaisa)}
                              </span>
                            </div>
                            <button
                              onClick={() => handleQuickSettle(tx.from, tx.to, tx.amountPaisa)}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium rounded-lg self-start sm:self-auto"
                            >
                              Settle Up
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Manual Settle Up Form */}
                  <div className="bg-white rounded-xl border border-slate-200 p-5">
                    <h2 className="text-sm font-bold text-slate-900 mb-3">Record a Payment</h2>
                    <form
                      onSubmit={handleManualSettle}
                      className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
                    >
                      <div>
                        <label className="block text-xs text-slate-500 mb-1">Payer</label>
                        <select
                          value={settleFrom}
                          onChange={(e) => setSettleFrom(e.target.value)}
                          className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                        >
                          {groupMembers.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-slate-500 mb-1">Paid To</label>
                        <select
                          value={settleTo}
                          onChange={(e) => setSettleTo(e.target.value)}
                          className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                        >
                          {groupMembers.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-slate-500 mb-1">Amount (PKR)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={settleAmount}
                          onChange={(e) => setSettleAmount(e.target.value)}
                          placeholder="0.00"
                          className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <button
                        type="submit"
                        className="py-2 px-4 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg"
                      >
                        Record Settlement
                      </button>
                    </form>
                  </div>
                </div>
              )}

              {/* TAB 2: ADD / EDIT EXPENSE */}
              {activeTab === 'add' && (
                <div className="bg-white rounded-xl border border-slate-200 p-5">
                  <h2 className="text-base font-bold text-slate-900 mb-4">
                    {editingExpenseId ? 'Edit Expense' : 'Add New Expense'}
                  </h2>

                  <form onSubmit={handleSaveExpense} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Description
                        </label>
                        <input
                          type="text"
                          value={desc}
                          onChange={(e) => setDesc(e.target.value)}
                          placeholder="e.g. Dinner at Monal"
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Amount (PKR)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={amount}
                          onChange={(e) => setAmount(e.target.value)}
                          placeholder="e.g. 4500"
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
                        <input
                          type="date"
                          value={date}
                          onChange={(e) => setDate(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Category
                        </label>
                        <select
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                        >
                          {CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Paid By
                        </label>
                        <select
                          value={paidBy}
                          onChange={(e) => setPaidBy(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                        >
                          {groupMembers.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Split Type Selector */}
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-2">
                        Split Method
                      </label>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setSplitType('equal')}
                          className={`px-4 py-1.5 text-xs font-medium rounded-lg border ${
                            splitType === 'equal'
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white text-slate-600 border-slate-300'
                          }`}
                        >
                          Equal Split
                        </button>
                        <button
                          type="button"
                          onClick={() => setSplitType('custom')}
                          className={`px-4 py-1.5 text-xs font-medium rounded-lg border ${
                            splitType === 'custom'
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white text-slate-600 border-slate-300'
                          }`}
                        >
                          Custom Exact Amounts
                        </button>
                      </div>
                    </div>

                    {/* Split Details */}
                    {splitType === 'equal' ? (
                      <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
                        <div className="text-xs font-medium text-slate-600">
                          Split equally between:
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {groupMembers.map((m) => {
                            const checked = selectedMembers.includes(m.id);
                            return (
                              <label
                                key={m.id}
                                className="flex items-center justify-between p-2 bg-white rounded border border-slate-200 text-sm cursor-pointer"
                              >
                                <span className="flex items-center gap-2">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => {
                                      if (checked) {
                                        setSelectedMembers(
                                          selectedMembers.filter((id) => id !== m.id)
                                        );
                                      } else {
                                        setSelectedMembers([...selectedMembers, m.id]);
                                      }
                                    }}
                                  />
                                  {m.name}
                                </span>
                                <span className="text-xs text-slate-500">
                                  {checked && totalInputPaisa > 0
                                    ? formatPKR(
                                        splitEqually(totalInputPaisa, selectedMembers).find(
                                          (s) => s.userId === m.id
                                        )?.amountPaisa || 0
                                      )
                                    : 'PKR 0'}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 space-y-2.5">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-slate-600">
                            Enter exact PKR share for each person:
                          </span>
                          <span
                            className={`font-semibold ${
                              customSumPaisa === totalInputPaisa
                                ? 'text-emerald-600'
                                : 'text-red-600'
                            }`}
                          >
                            Entered: {formatPKR(customSumPaisa)} / {formatPKR(totalInputPaisa)}
                          </span>
                        </div>
                        {groupMembers.map((m) => (
                          <div key={m.id} className="flex items-center justify-between gap-3">
                            <span className="text-sm text-slate-700">{m.name}</span>
                            <input
                              type="number"
                              step="0.01"
                              value={customSplits[m.id] || ''}
                              onChange={(e) =>
                                setCustomSplits({ ...customSplits, [m.id]: e.target.value })
                              }
                              placeholder="0.00"
                              className="w-32 px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg bg-white text-right"
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    {formError && (
                      <p className="text-xs font-medium text-red-600 bg-red-50 p-2.5 rounded-lg">
                        {formError}
                      </p>
                    )}

                    <div className="flex gap-2 pt-2">
                      <button
                        type="submit"
                        className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg"
                      >
                        {editingExpenseId ? 'Update Expense' : 'Save Expense'}
                      </button>
                      {editingExpenseId && (
                        <button
                          type="button"
                          onClick={() => {
                            resetExpenseForm();
                            setActiveTab('history');
                          }}
                          className="px-4 py-2 bg-slate-100 text-slate-600 text-sm font-medium rounded-lg"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>
                </div>
              )}

              {/* TAB 3: HISTORY */}
              {activeTab === 'history' && (
                <div className="space-y-4">
                  {/* Filters */}
                  <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                      <Filter className="w-3.5 h-3.5" /> Filters:
                    </div>
                    <select
                      value={filterMember}
                      onChange={(e) => setFilterMember(e.target.value)}
                      className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="all">All Members</option>
                      {groupMembers.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={filterCategory}
                      onChange={(e) => setFilterCategory(e.target.value)}
                      className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="all">All Categories</option>
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <input
                      type="date"
                      value={filterDate}
                      onChange={(e) => setFilterDate(e.target.value)}
                      className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                    />
                    {(filterMember !== 'all' || filterCategory !== 'all' || filterDate) && (
                      <button
                        onClick={() => {
                          setFilterMember('all');
                          setFilterCategory('all');
                          setFilterDate('');
                        }}
                        className="text-xs text-emerald-600 hover:underline"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  {/* Settlements List */}
                  {filteredSettlements.length > 0 && (
                    <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Recorded Settlements
                      </h3>
                      {filteredSettlements.map((s) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between p-2.5 bg-emerald-50/70 border border-emerald-100 rounded-lg text-sm"
                        >
                          <span>
                            <strong>{getUserName(s.fromUserId)}</strong> paid{' '}
                            <strong>{getUserName(s.toUserId)}</strong>{' '}
                            <span className="font-semibold text-emerald-700">
                              {formatPKR(s.amountPaisa)}
                            </span>
                          </span>
                          <span className="text-xs text-slate-400">{s.date}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Expenses List */}
                  <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <Receipt className="w-3.5 h-3.5" /> Expenses
                    </h3>

                    {filteredExpenses.length === 0 ? (
                      <p className="text-sm text-slate-400 py-4 text-center">
                        No matching expenses found.
                      </p>
                    ) : (
                      filteredExpenses.map((exp) => (
                        <div
                          key={exp.id}
                          className="p-3.5 rounded-lg border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-slate-900 text-sm">
                                {exp.description}
                              </span>
                              <span className="text-[11px] px-2 py-0.5 bg-slate-100 text-slate-600 rounded">
                                {exp.category}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-1">
                              Paid by <strong>{getUserName(exp.paidBy)}</strong> on {exp.date} •{' '}
                              {exp.splitType === 'equal' ? 'Split equally' : 'Custom split'}
                            </p>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-4">
                            <span className="font-bold text-slate-900 text-sm">
                              {formatPKR(exp.amountPaisa)}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handleEditExpense(exp)}
                                title="Edit expense"
                                className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-slate-100 rounded"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteExpense(exp.id)}
                                title="Delete expense"
                                className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}
