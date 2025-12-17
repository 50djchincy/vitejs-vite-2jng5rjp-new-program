import React, { useState, useMemo, useEffect } from 'react';
import { initializeApp } from "firebase/app";
import { 
  getFirestore, 
  collection, 
  doc, 
  onSnapshot, 
  query, 
  orderBy, 
  writeBatch,
  updateDoc
} from "firebase/firestore";
import {
  LayoutDashboard,
  Wallet,
  TrendingDown,
  Mountain,
  Users,
  FileText,
  Plus,
  Save,
  DollarSign,
  CreditCard,
  Calendar,
  CheckCircle,
  Calculator,
  Coins,
  Banknote,
  ArrowRight,
  Globe,
  Bell,
  LogOut,
  Menu,
  X,
  ChevronRight,
  AlertCircle
} from 'lucide-react';

/** =========================================================================
 * SECTION 0: FIREBASE CONFIG
 * ========================================================================= */

const firebaseConfig = {
  apiKey: "AIzaSyDeLW60g4WeLwMsC_kn1WR1fZtlsuytePQ",
  authDomain: "mystockrestnewblue.firebaseapp.com",
  projectId: "mystockrestnewblue",
  storageBucket: "mystockrestnewblue.firebasestorage.app",
  messagingSenderId: "187297215146",
  appId: "1:187297215146:web:43a5496a685d1c02f316d3"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const DB_KEYS = {
  TRANSACTIONS: 'mozz_transactions',
  ACCOUNTS: 'mozz_accounts',
  STAFF: 'mozz_staff',
  RECURRING: 'mozz_recurring',
  DAY_LOGS: 'mozz_day_logs' 
};

/** =========================================================================
 * SECTION 1: TYPES & CONFIG
 * ========================================================================= */

const BILL_DENOMINATIONS = [5000, 2000, 1000, 500, 100, 50, 20, 10];

const DEFAULT_CATEGORIES = [
  'Vegetables', 'Meat/Fish', 'Dry Goods', 'Maintenance', 'Utilities',
  'Transport', 'Salary/Advance', 'Inter-Resto', 'Rent', 'Packaging',
  'Marketing', 'Cleaning', 'Other'
];

const INITIAL_ACCOUNTS = [
  { id: 'FLOAT', name: 'Main Cash Float', balance: 50000, currency: 'LKR' },
  { id: 'STAFF_CARD', name: 'Staff Expense Card', balance: 125000, currency: 'LKR' },
  { id: 'OWNER_BANK', name: 'Owner Main Bank', balance: 4500000, currency: 'LKR' },
  { id: 'FOREIGN_HOLDING', name: 'Foreign Currency', balance: 0, currency: 'LKR' },
  { id: 'SAFE_RESERVE', name: 'Office Safe', balance: 250000, currency: 'LKR' },
  { id: 'HIKING_RECEIVABLE', name: 'Hiking Bar Due', balance: 45000, currency: 'LKR' },
  { id: 'PENDING_BILLS', name: 'Unpaid Bills', balance: 0, currency: 'LKR', isLiability: true },
];

const INITIAL_STAFF = [
  { id: '1', name: 'Kamal (Mgr)', role: 'Manager', dailyRate: 2500, advanceBalance: 5000, status: 'Present' },
  { id: '2', name: 'Nimal', role: 'Staff', dailyRate: 1800, advanceBalance: 0, status: 'Present' },
  { id: '3', name: 'Sunil', role: 'Staff', dailyRate: 1800, advanceBalance: 2000, status: 'Absent' },
  { id: '4', name: 'Chathura', role: 'Staff', dailyRate: 1800, advanceBalance: 500, status: 'Present' },
];

const INITIAL_RECURRING = [
  { id: 'REC-1', name: 'Internet Bill', amount: 4500, frequency: 'Monthly', nextDueDate: new Date().toISOString().split('T')[0], sourceAccount: 'STAFF_CARD', category: 'Utilities', payee: 'SLT Mobitel' },
  { id: 'REC-2', name: 'Vegetable Supplier', amount: 25000, frequency: 'Weekly', nextDueDate: '2025-10-25', sourceAccount: 'FLOAT', category: 'Vegetables', payee: 'Market Vendor' },
];

/** =========================================================================
 * SECTION 2: HELPER COMPONENTS
 * ========================================================================= */

const formatCurrency = (amount, currency = 'LKR') => {
  return new Intl.NumberFormat('en-LK', {
    style: 'currency',
    currency: currency,
    maximumFractionDigits: 0,
  }).format(amount);
};

const getBalance = (accounts, id) => accounts.find((a) => a.id === id)?.balance || 0;

const Card = ({ children, className = '' }) => (
  <div className={`bg-white rounded-xl shadow-sm border border-slate-200 ${className}`}>
    {children}
  </div>
);

const Button = ({ onClick, children, variant = 'primary', className = '', disabled = false }) => {
  const baseStyle = 'px-4 py-3 sm:py-2 rounded-lg font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed text-sm active:scale-95 transform duration-100';
  const variants = {
    primary: 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-200',
    secondary: 'bg-slate-100 text-slate-700 hover:bg-slate-200',
    danger: 'bg-red-50 text-red-600 hover:bg-red-100 border border-red-100',
    outline: 'border border-slate-300 text-slate-700 hover:bg-slate-50',
    success: 'bg-green-600 text-white hover:bg-green-700 shadow-sm shadow-green-200',
    ghost: 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
  };
  return (
    <button onClick={onClick} disabled={disabled} className={`${baseStyle} ${variants[variant]} ${className}`}>
      {children}
    </button>
  );
};

const Input = ({ label, value, onChange, type = 'text', placeholder = '', className = '' }) => (
  <div className={`flex flex-col gap-1 mb-3 ${className}`}>
    {label && <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">{label}</label>}
    <input
      type={type}
      value={value === 0 && type === 'number' ? '' : value}
      onFocus={(e) => type === 'number' && e.target.select()}
      onChange={onChange}
      placeholder={placeholder}
      className="border border-slate-300 rounded-lg px-3 py-3 sm:py-2 text-slate-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-none transition-all w-full text-base"
    />
  </div>
);

const Select = ({ label, value, onChange, options, className = '' }) => (
  <div className={`flex flex-col gap-1 mb-3 ${className}`}>
    {label && <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">{label}</label>}
    <select
      value={value}
      onChange={onChange}
      className="border border-slate-300 rounded-lg px-3 py-3 sm:py-2 bg-white text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none w-full text-base"
    >
      {options.map(opt => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
  </div>
);

/** =========================================================================
 * SECTION 3: SUB-VIEWS
 * ========================================================================= */

// --- 3.1 DASHBOARD ---
const DashboardView = ({ dayLog, accounts, recurringPayments, transactions, onPayRecurring }) => {
  const duePayments = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return recurringPayments.filter(rp => rp.nextDueDate <= today);
  }, [recurringPayments]);

  const recentTx = transactions.slice(0, 5);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800">Dashboard</h2>
          <p className="text-slate-500 text-sm">Overview for {new Date().toDateString()}</p>
        </div>
        <div className={`px-4 py-2 rounded-full text-sm font-bold flex items-center gap-2 self-start ${dayLog?.status === 'OPEN' ? 'bg-green-100 text-green-700 border border-green-200' : 'bg-red-50 text-red-600 border border-red-100'}`}>
          {dayLog?.status === 'OPEN' ? <CheckCircle size={16} /> : <LogOut size={16} />}
          {dayLog?.status === 'OPEN' ? 'Day Open' : 'Day Closed'}
        </div>
      </header>

      {/* Account Cards - Responsive Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 sm:p-5 border-l-4 border-l-green-500">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Cash Float</p>
              <h3 className="text-xl sm:text-2xl font-bold text-slate-800 mt-1">{formatCurrency(getBalance(accounts, 'FLOAT'))}</h3>
            </div>
            <div className="p-2 bg-green-50 rounded-lg text-green-600"><Coins size={20} /></div>
          </div>
        </Card>
        <Card className="p-4 sm:p-5 border-l-4 border-l-blue-500">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Staff Card</p>
              <h3 className="text-xl sm:text-2xl font-bold text-slate-800 mt-1">{formatCurrency(getBalance(accounts, 'STAFF_CARD'))}</h3>
            </div>
            <div className="p-2 bg-blue-50 rounded-lg text-blue-600"><CreditCard size={20} /></div>
          </div>
        </Card>
        <Card className="p-4 sm:p-5 border-l-4 border-l-amber-500">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Hiking Bar Due</p>
              <h3 className="text-xl sm:text-2xl font-bold text-slate-800 mt-1">{formatCurrency(getBalance(accounts, 'HIKING_RECEIVABLE'))}</h3>
            </div>
            <div className="p-2 bg-amber-50 rounded-lg text-amber-600"><Mountain size={20} /></div>
          </div>
        </Card>
        <Card className="p-4 sm:p-5 border-l-4 border-l-purple-500">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Safe Reserve</p>
              <h3 className="text-xl sm:text-2xl font-bold text-slate-800 mt-1">{formatCurrency(getBalance(accounts, 'SAFE_RESERVE'))}</h3>
            </div>
            <div className="p-2 bg-purple-50 rounded-lg text-purple-600"><Wallet size={20} /></div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
            {duePayments.length > 0 && (
             <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
               <div className="flex items-center gap-2 mb-3 text-orange-800 font-bold">
                 <Bell size={20} />
                 <span>Bills Due Today ({duePayments.length})</span>
               </div>
               <div className="space-y-3">
                 {duePayments.map((rp) => (
                   <div key={rp.id} className="bg-white p-3 rounded-lg shadow-sm border border-orange-100 flex justify-between items-center">
                     <div className="flex items-center gap-3">
                       <div className="h-10 w-10 bg-orange-100 rounded-full flex items-center justify-center text-orange-600">
                         <Calendar size={18} />
                       </div>
                       <div>
                         <p className="font-bold text-slate-800 text-sm">{rp.name}</p>
                         <p className="text-xs text-slate-500">{formatCurrency(rp.amount)}</p>
                       </div>
                     </div>
                     <Button variant="primary" onClick={() => onPayRecurring(rp)} className="text-xs px-3 h-8">Pay</Button>
                   </div>
                 ))}
               </div>
             </div>
           )}

           <Card className="p-4 sm:p-6">
             <h3 className="font-bold text-lg mb-4 text-slate-800">Recent Activity</h3>
             <div className="space-y-4">
               {recentTx.length === 0 ? (
                 <p className="text-slate-400 text-sm text-center py-4">No transactions yet.</p>
               ) : (
                 recentTx.map((tx) => (
                   <div key={tx.id} className="flex items-center justify-between pb-3 border-b border-slate-50 last:border-0 last:pb-0">
                     <div className="flex items-center gap-3 overflow-hidden">
                       <div className={`p-2 rounded-full flex-shrink-0 ${
                         tx.type === 'INCOME' || tx.type === 'SALES' ? 'bg-green-100 text-green-600' :
                         tx.type === 'EXPENSE' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'
                       }`}>
                         {tx.type === 'INCOME' || tx.type === 'SALES' ? <TrendingDown className="rotate-180" size={16} /> : 
                          tx.type === 'EXPENSE' ? <TrendingDown size={16} /> : <ArrowRight size={16} />}
                       </div>
                       <div className="min-w-0">
                         <p className="text-sm font-bold text-slate-800 truncate">{tx.description}</p>
                         <p className="text-xs text-slate-500 truncate">{tx.category} • {tx.sourceAccount}</p>
                       </div>
                     </div>
                     <span className={`font-mono font-bold text-sm flex-shrink-0 ${
                       tx.type === 'INCOME' || tx.type === 'SALES' ? 'text-green-600' : 'text-slate-800'
                     }`}>
                       {tx.type === 'EXPENSE' || tx.type === 'TRANSFER' ? '-' : '+'}{formatCurrency(tx.amount)}
                     </span>
                   </div>
                 ))
               )}
             </div>
           </Card>
        </div>

        <div className="space-y-6">
            <div className="bg-slate-900 rounded-xl p-6 text-white relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 opacity-10">
                <LayoutDashboard size={120} />
              </div>
              <h3 className="text-lg font-bold mb-2">System Status</h3>
              <div className="space-y-4 relative z-10">
                <div className="flex justify-between text-sm border-b border-slate-700 pb-2">
                   <span className="text-slate-400">Date</span>
                   <span className="font-mono">{new Date().toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between text-sm border-b border-slate-700 pb-2">
                   <span className="text-slate-400">Total Txns</span>
                   <span className="font-mono">{transactions.length}</span>
                </div>
                <div className="flex justify-between text-sm pb-2">
                   <span className="text-slate-400">Pending Bills</span>
                   <span className="font-mono text-red-400">{formatCurrency(getBalance(accounts, 'PENDING_BILLS'))}</span>
                </div>
              </div>
            </div>
        </div>
      </div>
    </div>
  );
};

// --- 3.2 EXPENSES ---
const ExpensesView = ({ accounts, onAddTransaction }) => {
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(DEFAULT_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [payee, setPayee] = useState('');
  const [source, setSource] = useState('FLOAT');
  const [isCredit, setIsCredit] = useState(false);

  const handleSubmit = () => {
    if (!amount || !description) return;
    
    const finalSource = isCredit ? 'PENDING_BILLS' : source;

    const tx = {
      date: new Date().toISOString().split('T')[0],
      amount: Number(amount),
      type: 'EXPENSE',
      category,
      payee: payee || 'General',
      description,
      sourceAccount: finalSource,
      enteredBy: 'Manager',
      isLiability: isCredit,
      timestamp: Date.now()
    };

    onAddTransaction(tx);
    setAmount('');
    setDescription('');
    setPayee('');
    setIsCredit(false);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 bg-red-100 text-red-600 rounded-xl"><Wallet size={24} /></div>
        <div>
          <h2 className="text-2xl font-bold text-slate-800">New Expense</h2>
          <p className="text-slate-500">Record a payment or bill.</p>
        </div>
      </div>

      <Card className="p-4 sm:p-6 space-y-4">
        {/* Responsive Grid for Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Amount (LKR)" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" className="text-lg" />
          <Select 
            label="Category" 
            value={category} 
            onChange={(e) => setCategory(e.target.value)} 
            options={DEFAULT_CATEGORIES.map(c => ({ label: c, value: c }))} 
          />
        </div>

        <Input label="Description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g., 5kg Tomatoes" />
        <Input label="Payee / Shop Name" value={payee} onChange={(e) => setPayee(e.target.value)} placeholder="e.g., Keels" />

        <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
                <input type="checkbox" checked={isCredit} onChange={(e) => setIsCredit(e.target.checked)} className="w-5 h-5 rounded text-blue-600" />
                This is a Credit Bill (Pay Later)
              </label>
            </div>
            
            {!isCredit && (
              <div className="animate-in fade-in">
                <Select 
                  label="Paid From Account" 
                  value={source} 
                  onChange={(e) => setSource(e.target.value)} 
                  options={accounts.filter(a => !a.isLiability).map(a => ({ label: `${a.name} (${formatCurrency(a.balance)})`, value: a.id }))} 
                />
              </div>
            )}
            {isCredit && (
              <p className="text-xs text-red-500 bg-red-50 p-2 rounded">
                <AlertCircle size={12} className="inline mr-1" />
                Amount will be added to <strong>Unpaid Bills</strong> liability.
              </p>
            )}
        </div>

        <Button onClick={handleSubmit} className="w-full justify-center py-3 text-lg" disabled={!amount || !description}>
          <CheckCircle size={20} /> Record Expense
        </Button>
      </Card>
    </div>
  );
};

// --- 3.3 HIKING BAR ---
const HikingBarView = ({ accounts, onAddTransaction }) => {
  const [amount, setAmount] = useState('');
  const [settleAmount, setSettleAmount] = useState('');
  
  const receivable = getBalance(accounts, 'HIKING_RECEIVABLE');

  const handleAddDue = () => {
    if(!amount) return;
    onAddTransaction({
      date: new Date().toISOString().split('T')[0],
      amount: Number(amount),
      type: 'SALES', 
      category: 'Hiking Bar Food',
      description: 'Food sent to Hiking Bar',
      sourceAccount: 'HIKING_RECEIVABLE',
      destinationAccount: 'HIKING_RECEIVABLE',
      enteredBy: 'Manager',
      isHikingAdjustment: true,
      adjustmentType: 'ADD',
      timestamp: Date.now()
    });
    setAmount('');
  };

  const handleSettle = () => {
    if(!settleAmount) return;
    onAddTransaction({
      date: new Date().toISOString().split('T')[0],
      amount: Number(settleAmount),
      type: 'TRANSFER',
      category: 'Hiking Settlement',
      description: 'Payment from Hiking Bar',
      sourceAccount: 'HIKING_RECEIVABLE',
      destinationAccount: 'FLOAT',
      enteredBy: 'Manager',
      timestamp: Date.now()
    });
    setSettleAmount('');
  };

  return (
    <div className="space-y-6">
       <div className="flex items-center gap-3">
        <div className="p-3 bg-amber-100 text-amber-700 rounded-xl"><Mountain size={24} /></div>
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Hiking Bar</h2>
          <p className="text-slate-500">Manage internal transfers.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6 bg-amber-50 border-amber-200">
           <h3 className="text-amber-800 font-bold uppercase text-xs mb-2">Current Outstanding</h3>
           <p className="text-4xl font-bold text-slate-800 mb-6">{formatCurrency(receivable)}</p>
           
           <div className="bg-white p-4 rounded-xl border border-amber-100 shadow-sm space-y-4">
             <h4 className="font-bold text-sm text-slate-700">Record Food Sent</h4>
             <div className="flex flex-col sm:flex-row gap-2">
                <Input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="Amount" className="mb-0 flex-1" />
                <Button onClick={handleAddDue} variant="secondary" className="whitespace-nowrap">Add to Due</Button>
             </div>
             <p className="text-xs text-slate-400">Increases the amount Hiking Bar owes.</p>
           </div>
        </Card>

        <Card className="p-6">
           <h3 className="text-slate-800 font-bold mb-4 flex items-center gap-2"><Banknote size={18}/> Settle Payment</h3>
           <p className="text-sm text-slate-500 mb-4">Record cash received from Hiking Bar.</p>
           
           <div className="space-y-4">
             <Input label="Amount Received" type="number" value={settleAmount} onChange={e => setSettleAmount(e.target.value)} />
             <Button onClick={handleSettle} variant="success" className="w-full justify-center">
               Confirm Receipt
             </Button>
           </div>
        </Card>
      </div>
    </div>
  );
};

// --- 3.4 STAFF VIEW ---
const StaffView = ({ staff, onAddTransaction, onUpdateStaff }) => {
  const [advanceAmount, setAdvanceAmount] = useState('');
  const [selectedStaff, setSelectedStaff] = useState(staff[0]?.id);

  const toggleStatus = (staffId, currentStatus) => {
    const next = currentStatus === 'Present' ? 'Absent' : currentStatus === 'Absent' ? 'Holiday' : 'Present';
    onUpdateStaff(staffId, { status: next });
  };

  const handleAdvance = () => {
    if(!advanceAmount) return;
    const staffMember = staff.find(s => s.id === selectedStaff);
    
    // 1. Transaction
    onAddTransaction({
      date: new Date().toISOString().split('T')[0],
      amount: Number(advanceAmount),
      type: 'EXPENSE',
      category: 'Salary/Advance',
      description: `Advance for ${staffMember.name}`,
      sourceAccount: 'FLOAT',
      destinationAccount: 'STAFF_ADVANCE', // Virtual
      enteredBy: 'Manager',
      staffId: staffMember.id,
      timestamp: Date.now()
    });

    // 2. Update Staff Record in DB
    onUpdateStaff(selectedStaff, { 
      advanceBalance: (staffMember.advanceBalance || 0) + Number(advanceAmount) 
    });

    setAdvanceAmount('');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-3 bg-purple-100 text-purple-700 rounded-xl"><Users size={24} /></div>
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Staff & Payroll</h2>
          <p className="text-slate-500">Attendance and Advances.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
           {staff.map(s => (
             <Card key={s.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 bg-slate-200 rounded-full flex items-center justify-center font-bold text-slate-600">
                    {s.name.substring(0,2)}
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800">{s.name}</h4>
                    <p className="text-xs text-slate-500">{s.role} • Rate: {formatCurrency(s.dailyRate)}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto border-t sm:border-0 pt-3 sm:pt-0">
                   <div className="text-left sm:text-right">
                     <p className="text-xs text-slate-400 uppercase">Advance Taken</p>
                     <p className="font-bold text-red-500">{formatCurrency(s.advanceBalance)}</p>
                   </div>
                   <button 
                     onClick={() => toggleStatus(s.id, s.status)}
                     className={`px-3 py-2 rounded-full text-xs font-bold w-24 ${
                       s.status === 'Present' ? 'bg-green-100 text-green-700' : 
                       s.status === 'Absent' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'
                     }`}
                   >
                     {s.status}
                   </button>
                </div>
             </Card>
           ))}
        </div>

        <div className="space-y-6">
           <Card className="p-6 sticky top-6">
             <h3 className="font-bold text-slate-800 mb-4">Quick Advance</h3>
             <Select 
               label="Staff Member"
               value={selectedStaff}
               onChange={e => setSelectedStaff(e.target.value)}
               options={staff.map(s => ({ label: s.name, value: s.id }))}
             />
             <Input label="Amount" type="number" value={advanceAmount} onChange={e => setAdvanceAmount(e.target.value)} />
             <Button onClick={handleAdvance} className="w-full justify-center">Give Advance (Cash)</Button>
           </Card>
        </div>
      </div>
    </div>
  );
};

// --- 3.5 DAILY OPS (OPEN/CLOSE) ---
const DayCloseForm = ({ dayLog, onUpdateDayLog, addTransaction, currentDate, accounts }) => {
  const [totalPosSales, setTotalPosSales] = useState(0);
  const [cardSales, setCardSales] = useState(0);
  const [creditSales, setCreditSales] = useState(0);
  const [hikingDeduction, setHikingDeduction] = useState(0);
  const [foreignVal, setForeignVal] = useState(0);
  const [foreignNote, setForeignNote] = useState('');
  const [enteredBanking, setEnteredBanking] = useState('');
  
  const [counts, setCounts] = useState({});
  const [coinTotal, setCoinTotal] = useState('');

  const physicalCashTotal = useMemo(() => {
    let total = 0;
    BILL_DENOMINATIONS.forEach((denom) => {
      const count = parseInt(counts[denom] || '0');
      total += count * denom;
    });
    total += Number(coinTotal || 0);
    return total;
  }, [counts, coinTotal]);

  const expensesCash = dayLog.expensesCash || 0;
  const netCashSales = totalPosSales - cardSales - creditSales - hikingDeduction - foreignVal;
  const expectedCash = dayLog.openingFloat + netCashSales - expensesCash;
  const difference = physicalCashTotal - expectedCash;
  
  const handleCountChange = (denom, val) => {
    setCounts(prev => ({ ...prev, [denom]: val }));
  };

  const handleCloseDay = () => {
    const actualBankingAmount = Number(enteredBanking);
    
    if (netCashSales > 0) {
      addTransaction({
        date: currentDate,
        amount: netCashSales,
        type: 'SALES',
        category: 'Daily Sales',
        description: 'Net Cash Sales (POS)',
        sourceAccount: 'OWNER_BANK', 
        destinationAccount: 'FLOAT',
        enteredBy: 'Manager',
        payee: 'General Public',
        timestamp: Date.now()
      });
    }

    if (hikingDeduction > 0) {
      addTransaction({
        date: currentDate,
        amount: hikingDeduction,
        type: 'SALES',
        category: 'Hiking Sales',
        description: 'Hiking Bar Food (From POS)',
        sourceAccount: 'OWNER_BANK',
        destinationAccount: 'HIKING_RECEIVABLE',
        enteredBy: 'Manager',
        isHikingAdjustment: true,
        adjustmentType: 'ADD', 
        timestamp: Date.now()
      });
    }

    if (foreignVal > 0) {
      addTransaction({
        date: currentDate,
        amount: foreignVal,
        type: 'TRANSFER',
        category: 'Foreign Currency',
        description: `FX Held: ${foreignNote}`,
        sourceAccount: 'FLOAT',
        destinationAccount: 'FOREIGN_HOLDING',
        enteredBy: 'Manager',
        payee: 'System',
        timestamp: Date.now()
      });
    }

    if (actualBankingAmount > 0) {
      addTransaction({
        date: currentDate,
        amount: actualBankingAmount,
        type: 'TRANSFER',
        category: 'Banking',
        description: 'End of Day Deposit',
        sourceAccount: 'FLOAT',
        destinationAccount: 'STAFF_CARD', 
        enteredBy: 'Manager',
        payee: 'Bank',
        timestamp: Date.now()
      });
    }

    onUpdateDayLog({
      totalPosSales,
      cashSales: netCashSales,
      cardSales,
      creditSales,
      hikingDeduction,
      foreignCurrencyVal: foreignVal,
      closingCashActual: physicalCashTotal,
      cashDifference: difference,
      bankedAmount: actualBankingAmount,
      status: 'CLOSED',
    });
  };

  if (dayLog.status === 'CLOSED') {
    return (
      <div className="text-center py-20 bg-slate-50 rounded-xl border border-slate-200">
        <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle size={32} />
        </div>
        <h2 className="text-2xl font-bold text-slate-800">Day Closed Successfully</h2>
        <p className="text-slate-500 mt-2">See you tomorrow!</p>
        <div className="mt-6 flex justify-center gap-8 text-sm">
          <div>
            <p className="text-slate-400">Closing Physical</p>
            <p className="font-bold text-slate-800">{formatCurrency(dayLog.closingCashActual)}</p>
          </div>
          <div>
            <p className="text-slate-400">Banked</p>
            <p className="font-bold text-slate-800">{formatCurrency(dayLog.bankedAmount)}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-20">
      <h2 className="text-2xl font-bold text-slate-800">End of Day Reconciliation</h2>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* COL 1: Sales Data */}
        <div className="space-y-6">
          <Card className="p-4 sm:p-6">
            <h3 className="font-bold text-lg mb-4 text-blue-800 flex items-center gap-2"><DollarSign size={20} /> 1. Sales & Deductions</h3>
            <div className="mb-4"><Input label="Total Sales (POS Grand Total)" type="number" value={totalPosSales} onChange={(e) => setTotalPosSales(Number(e.target.value))} className="font-bold" /></div>
            <div className="space-y-3 pl-2 border-l-2 border-slate-100">
              <p className="text-xs font-bold text-slate-400 uppercase">Less: Non-Cash Items</p>
              <Input label="Card Sales" type="number" value={cardSales} onChange={(e) => setCardSales(Number(e.target.value))} />
              <Input label="Credit Bills" type="number" value={creditSales} onChange={(e) => setCreditSales(Number(e.target.value))} />
              <Input label="Hiking Bar Sales (Included in POS)" type="number" value={hikingDeduction} onChange={(e) => setHikingDeduction(Number(e.target.value))} />
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 bg-purple-50 p-3 rounded-lg">
              <div className="flex items-center gap-2 mb-2 text-purple-800"><Globe size={16} /><span className="text-xs font-bold uppercase">Foreign Currency (LKR Value)</span></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Input label="LKR Value" type="number" value={foreignVal} onChange={(e) => setForeignVal(Number(e.target.value))} />
                <Input label="Note" value={foreignNote} onChange={(e) => setForeignNote(e.target.value)} />
              </div>
            </div>
          </Card>
        </div>

        {/* COL 2: Expected Logic */}
        <div className="space-y-6">
          <Card className="p-4 sm:p-6">
            <h3 className="font-bold text-lg mb-4 text-purple-800 flex items-center gap-2"><Calculator size={20} /> 2. Expected Cash</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600"><span>Opening Float</span><span>{formatCurrency(dayLog.openingFloat)}</span></div>
              <div className="flex justify-between text-slate-800 font-bold border-t border-slate-100 pt-1"><span>+ Net Cash Sales</span><span>{formatCurrency(netCashSales)}</span></div>
              <div className="flex justify-between text-red-600 font-medium"><span>- Expenses (Cash)</span><span>({formatCurrency(expensesCash)})</span></div>
              <div className="flex justify-between text-slate-900 font-bold text-lg border-t-2 border-slate-800 pt-2 mt-2">
                 <span>EXPECTED CASH</span>
                 <span>{formatCurrency(expectedCash)}</span>
              </div>
            </div>
          </Card>

          <Card className="p-4 sm:p-6 border-2 border-slate-800 bg-slate-50">
             <h3 className="font-bold text-lg mb-4 text-slate-800 flex items-center gap-2"><Banknote size={20} /> 3. Physical Count</h3>
             {/* Responsive Denomination Grid */}
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 mb-4">
                {BILL_DENOMINATIONS.map(denom => (
                  <div key={denom} className="flex items-center gap-2 bg-white p-1 rounded border border-slate-100">
                    <span className="text-xs font-mono w-10 text-slate-500 font-bold text-right">{denom}</span>
                    <input 
                      type="number" 
                      placeholder="0"
                      className="w-full border-0 outline-none px-2 py-1 text-sm bg-transparent"
                      value={counts[denom] || ''}
                      onChange={(e) => handleCountChange(denom, e.target.value)}
                    />
                  </div>
                ))}
                <div className="sm:col-span-2 flex items-center gap-2 mt-2">
                   <span className="text-xs font-bold uppercase w-16 text-slate-500">Coins</span>
                   <input type="number" className="w-full border rounded px-2 py-1 text-sm" value={coinTotal} onChange={e => setCoinTotal(e.target.value)} />
                </div>
             </div>
             <div className="flex justify-between items-center pt-4 border-t border-slate-200">
                <span className="font-bold text-slate-500">Physical Total</span>
                <span className="font-bold text-2xl text-blue-600">{formatCurrency(physicalCashTotal)}</span>
             </div>
             {difference !== 0 && (
               <div className={`mt-2 text-center text-sm font-bold p-2 rounded ${difference < 0 ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                 Difference: {difference > 0 ? '+' : ''}{formatCurrency(difference)}
               </div>
             )}
          </Card>
        </div>

        {/* COL 3: Banking & Action */}
        <div className="space-y-6">
           <Card className="p-4 sm:p-6">
             <h3 className="font-bold text-lg mb-4 text-green-800 flex items-center gap-2"><Save size={20} /> 4. Banking & Close</h3>
             <div className="p-4 bg-yellow-50 rounded-lg mb-4 border border-yellow-200">
                <p className="text-xs text-yellow-800 font-bold uppercase mb-1">Suggested Banking</p>
                <p className="text-sm text-slate-600 mb-1">Keep 50,000 Float.</p>
                <p className="text-xl font-bold text-slate-800">{formatCurrency(Math.max(0, physicalCashTotal - 50000))}</p>
             </div>
             <Input label="Actual Cash Banked" type="number" value={enteredBanking} onChange={e => setEnteredBanking(e.target.value)} />
             
             <div className="border-t pt-4 mt-6">
                <Button onClick={handleCloseDay} variant="primary" className="w-full py-3 text-lg shadow-lg">
                  Close Day
                </Button>
             </div>
           </Card>
        </div>

      </div>
    </div>
  );
};

// --- 3.6 DAY OPEN ---
const DayOpenForm = ({ accounts, currentDate, onUpdateDayLog, addTransaction }) => {
  const currentSystemFloat = getBalance(accounts, 'FLOAT');
  const [floatAmount, setFloatAmount] = useState(currentSystemFloat);
  const [replenishSource, setReplenishSource] = useState('OWNER_BANK');
  const difference = floatAmount - currentSystemFloat;

  const handleOpen = () => {
    if (difference > 0) {
      addTransaction({
        date: currentDate,
        amount: difference,
        type: 'TRANSFER',
        category: 'Float Replenishment',
        description: 'Morning Float Top-up',
        sourceAccount: replenishSource,
        destinationAccount: 'FLOAT',
        enteredBy: 'Manager',
        payee: 'System',
        timestamp: Date.now()
      });
    }
    onUpdateDayLog({ openingFloat: floatAmount });
  };

  return (
    <Card className="p-6 sm:p-8 max-w-md mx-auto mt-10 shadow-lg border-t-4 border-t-blue-600">
      <div className="text-center mb-8">
        <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4 border border-blue-100"><Calendar size={32} /></div>
        <h3 className="text-2xl font-bold text-slate-800">Open Day</h3>
        <p className="text-slate-500 font-medium mt-1">{currentDate}</p>
      </div>
      <div className="space-y-5">
        <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
          <p className="text-xs text-slate-400 uppercase font-bold tracking-wider">System Expected Balance</p>
          <p className="text-2xl font-bold text-slate-700">{formatCurrency(currentSystemFloat)}</p>
        </div>
        
        <Input label="Actual Physical Float Count" type="number" value={floatAmount} onChange={(e) => setFloatAmount(Number(e.target.value))} className="text-lg" />
        
        {difference > 0 && (
          <div className="bg-orange-50 p-4 rounded-lg border border-orange-100 animate-in fade-in slide-in-from-top-2">
            <p className="text-sm text-orange-800 font-bold mb-2 flex items-center gap-2"><Plus size={16} /> Adding {formatCurrency(difference)}</p>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Source of Funds</label>
            <select className="w-full border border-orange-200 bg-white rounded-lg px-3 py-2 text-sm" value={replenishSource} onChange={(e) => setReplenishSource(e.target.value)}>
              <option value="OWNER_BANK">Owner Bank Withdrawal</option>
              <option value="SAFE_RESERVE">Office Safe / Personal</option>
            </select>
          </div>
        )}
        <Button onClick={handleOpen} className="w-full justify-center mt-6 py-3 text-lg">Start Operations</Button>
      </div>
    </Card>
  );
};

/** =========================================================================
 * SECTION 4: MAIN APP COMPONENT
 * ========================================================================= */

const MozzarellaApp = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  const [accounts, setAccounts] = useState([]);
  const [staff, setStaff] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [recurringPayments, setRecurringPayments] = useState([]);
  
  const [dayLog, setDayLog] = useState({
    date: new Date().toDateString(),
    status: 'OPEN',
    openingFloat: 50000,
    expensesCash: 0,
    totalPosSales: 0,
    closingCashActual: 0,
    bankedAmount: 0
  });

  useEffect(() => {
    const unsubAccounts = onSnapshot(query(collection(db, DB_KEYS.ACCOUNTS), orderBy('name')), (snapshot) => {
        if (snapshot.empty) {
            const batch = writeBatch(db);
            INITIAL_ACCOUNTS.forEach(acc => {
                const ref = doc(db, DB_KEYS.ACCOUNTS, acc.id);
                batch.set(ref, acc);
            });
            batch.commit();
        } else {
            setAccounts(snapshot.docs.map(d => ({ ...d.data(), id: d.id })));
        }
    });

    const unsubStaff = onSnapshot(collection(db, DB_KEYS.STAFF), (snapshot) => {
        if (snapshot.empty) {
            const batch = writeBatch(db);
            INITIAL_STAFF.forEach(s => {
                const ref = doc(db, DB_KEYS.STAFF, s.id);
                batch.set(ref, s);
            });
            batch.commit();
        } else {
            setStaff(snapshot.docs.map(d => ({ ...d.data(), id: d.id })));
        }
    });

    const unsubRec = onSnapshot(collection(db, DB_KEYS.RECURRING), (snapshot) => {
        if (snapshot.empty) {
            const batch = writeBatch(db);
            INITIAL_RECURRING.forEach(r => {
                const ref = doc(db, DB_KEYS.RECURRING, r.id);
                batch.set(ref, r);
            });
            batch.commit();
        } else {
            setRecurringPayments(snapshot.docs.map(d => ({ ...d.data(), id: d.id })));
        }
    });

    const unsubTx = onSnapshot(query(collection(db, DB_KEYS.TRANSACTIONS), orderBy('timestamp', 'desc')), (snapshot) => {
        setTransactions(snapshot.docs.map(d => ({ ...d.data(), id: d.id })));
    });

    const unsubDay = onSnapshot(doc(db, DB_KEYS.DAY_LOGS, 'current_day'), (docSnap) => {
        if (docSnap.exists()) {
            setDayLog(docSnap.data());
        } else {
            const defaultLog = {
                date: new Date().toDateString(),
                status: 'OPEN',
                openingFloat: 50000,
                expensesCash: 0,
                totalPosSales: 0,
                closingCashActual: 0,
                bankedAmount: 0
            };
            setDayLog(defaultLog);
        }
    });

    return () => {
        unsubAccounts();
        unsubStaff();
        unsubRec();
        unsubTx();
        unsubDay();
    };
  }, []);

  const addTransaction = async (tx) => {
    const batch = writeBatch(db);
    
    const txRef = doc(collection(db, DB_KEYS.TRANSACTIONS));
    batch.set(txRef, tx);

    const sourceAcc = accounts.find(a => a.id === tx.sourceAccount);
    if (sourceAcc) {
        const sourceRef = doc(db, DB_KEYS.ACCOUNTS, sourceAcc.id);
        let newBalance = sourceAcc.balance;
        if (sourceAcc.isLiability) {
            newBalance += tx.amount; 
        } else {
            newBalance -= tx.amount;
        }
        batch.update(sourceRef, { balance: newBalance });
    }

    let destId = tx.destinationAccount;
    if (destId) {
        const destAcc = accounts.find(a => a.id === destId);
        if (destAcc) {
            const destRef = doc(db, DB_KEYS.ACCOUNTS, destAcc.id);
            let newDestBal = destAcc.balance;
            
            if (tx.isHikingAdjustment && tx.adjustmentType === 'ADD' && destAcc.id === 'HIKING_RECEIVABLE') {
                 newDestBal += tx.amount;
            } else if (destAcc.isLiability) {
                newDestBal -= tx.amount;
            } else {
                newDestBal += tx.amount;
            }
            batch.update(destRef, { balance: newDestBal });
        }
    }

    if (tx.type === 'EXPENSE' && tx.sourceAccount === 'FLOAT') {
        const dayRef = doc(db, DB_KEYS.DAY_LOGS, 'current_day');
        batch.set(dayRef, { ...dayLog, expensesCash: (dayLog.expensesCash || 0) + tx.amount }, { merge: true });
    }

    await batch.commit();
  };

  const handleUpdateStaff = async (id, data) => {
      await updateDoc(doc(db, DB_KEYS.STAFF, id), data);
  };

  const handleUpdateDayLog = async (data) => {
      const ref = doc(db, DB_KEYS.DAY_LOGS, 'current_day');
      const batch = writeBatch(db);
      batch.set(ref, { ...dayLog, ...data }, { merge: true });
      await batch.commit();
  };

  const handlePayRecurring = (rp) => {
    const confirmed = window.confirm(`Pay ${rp.name} (${formatCurrency(rp.amount)}) now?`);
    if (!confirmed) return;

    addTransaction({
      date: new Date().toISOString().split('T')[0],
      amount: rp.amount,
      type: 'EXPENSE',
      category: rp.category,
      payee: rp.payee,
      description: `Recurring: ${rp.name}`,
      sourceAccount: rp.sourceAccount,
      enteredBy: 'System',
      timestamp: Date.now()
    });

    const next = new Date(rp.nextDueDate);
    if (rp.frequency === 'Monthly') next.setMonth(next.getMonth() + 1);
    else next.setDate(next.getDate() + 7);
    
    updateDoc(doc(db, DB_KEYS.RECURRING, rp.id), {
        nextDueDate: next.toISOString().split('T')[0]
    });
  };

  const renderView = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardView dayLog={dayLog} accounts={accounts} recurringPayments={recurringPayments} transactions={transactions} onPayRecurring={handlePayRecurring} />;
      case 'daily':
        return dayLog.status === 'CLOSED' 
          ? <div className="text-center py-20">
              <h2 className="text-xl">Day is Closed. Open tomorrow.</h2>
              <Button onClick={() => handleUpdateDayLog({ status:'OPEN', date: new Date().toDateString(), expensesCash:0, totalPosSales:0, cashSales:0, cardSales:0, creditSales:0, hikingDeduction:0, foreignCurrencyVal:0, bankedAmount:0 })} className="mx-auto mt-4">Start New Day</Button>
            </div>
          : (dayLog.openingFloat === 0 
              ? <DayOpenForm accounts={accounts} currentDate={dayLog.date} addTransaction={addTransaction} onUpdateDayLog={handleUpdateDayLog} />
              : <DayCloseForm dayLog={dayLog} onUpdateDayLog={handleUpdateDayLog} addTransaction={addTransaction} currentDate={dayLog.date} accounts={accounts} />
            );
      case 'expenses':
        return <ExpensesView accounts={accounts} onAddTransaction={addTransaction} />;
      case 'hiking':
        return <HikingBarView accounts={accounts} onAddTransaction={addTransaction} />;
      case 'staff':
        return <StaffView staff={staff} onUpdateStaff={handleUpdateStaff} onAddTransaction={addTransaction} />;
      case 'reports':
        return (
          <div className="space-y-4">
              <h2 className="text-2xl font-bold text-slate-800">Transaction History</h2>
              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-100 text-slate-500 uppercase text-xs">
                      <tr>
                        <th className="p-4 whitespace-nowrap">Date</th>
                        <th className="p-4 whitespace-nowrap">Description</th>
                        <th className="p-4 whitespace-nowrap">Category</th>
                        <th className="p-4 whitespace-nowrap">Source</th>
                        <th className="p-4 text-right whitespace-nowrap">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {transactions.map(tx => (
                        <tr key={tx.id} className="hover:bg-slate-50">
                          <td className="p-4 text-slate-500 whitespace-nowrap">{tx.date}</td>
                          <td className="p-4 font-medium text-slate-800">{tx.description}</td>
                          <td className="p-4 text-slate-500"><span className="bg-slate-100 px-2 py-1 rounded text-xs">{tx.category}</span></td>
                          <td className="p-4 text-slate-500">{tx.sourceAccount}</td>
                          <td className={`p-4 text-right font-mono font-bold ${tx.type === 'INCOME' || tx.type === 'SALES' ? 'text-green-600' : 'text-slate-700'}`}>
                            {tx.type === 'EXPENSE' ? '-' : ''}{formatCurrency(tx.amount)}
                          </td>
                        </tr>
                      ))}
                      {transactions.length === 0 && <tr><td colSpan="5" className="p-8 text-center text-slate-400">No records found.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </Card>
          </div>
        );
      default:
        return null;
    }
  };

  const NavItem = ({ id, label, icon: Icon }) => (
    <button
      onClick={() => { setActiveTab(id); setSidebarOpen(false); }}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
        activeTab === id ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/50' : 'hover:bg-slate-800 text-slate-400 hover:text-white'
      }`}
    >
      <Icon size={20} />
      <span className="font-medium text-base">{label}</span>
      {activeTab === id && <ChevronRight size={16} className="ml-auto opacity-50" />}
    </button>
  );

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-900 overflow-hidden">
      
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && <div className="fixed inset-0 bg-black/50 z-20 lg:hidden backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />}

      {/* Sidebar */}
      <aside className={`fixed lg:relative inset-y-0 left-0 w-72 bg-slate-900 text-slate-300 transform transition-transform duration-300 ease-in-out z-30 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'} flex flex-col shadow-2xl lg:shadow-none`}>
        <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-900">
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <span className="text-yellow-400 text-2xl">🍕</span> Mozzarella
            </h1>
            <p className="text-xs text-slate-500 mt-1">ERP v1.2 (Cloud)</p>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-500 hover:text-white transition-colors"><X size={28} /></button>
        </div>
        
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          <NavItem id="dashboard" label="Dashboard" icon={LayoutDashboard} />
          <NavItem id="daily" label="Daily Ops" icon={Calendar} />
          <NavItem id="expenses" label="Expenses" icon={Wallet} />
          <NavItem id="hiking" label="Hiking Bar" icon={Mountain} />
          <NavItem id="staff" label="Staff & Payroll" icon={Users} />
          <NavItem id="reports" label="Reports" icon={FileText} />
        </nav>

        <div className="p-4 border-t border-slate-800 bg-slate-900">
           <div className="bg-slate-800 rounded-lg p-3 flex items-center gap-3">
             <div className="h-10 w-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-lg">MG</div>
             <div>
               <p className="text-sm text-white font-bold">Manager</p>
               <p className="text-xs text-slate-400">Store #1</p>
             </div>
           </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden relative w-full">
        {/* Mobile Header */}
        <div className="lg:hidden bg-white border-b border-slate-200 p-4 flex items-center justify-between sticky top-0 z-10 shadow-sm">
           <button onClick={() => setSidebarOpen(true)} className="text-slate-700 p-1"><Menu size={28} /></button>
           <span className="font-bold text-slate-800 text-lg">Mozzarella ERP</span>
           <div className="w-8" />
        </div>

        <div className="flex-1 overflow-y-auto p-4 lg:p-8 bg-slate-50">
           <div className="max-w-7xl mx-auto pb-10">
             {renderView()}
           </div>
        </div>
      </main>
    </div>
  );
};

export default MozzarellaApp;