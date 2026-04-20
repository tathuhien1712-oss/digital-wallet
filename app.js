// Digital Wallet — Transfer to Bank | BA Kit Prototype v1.0
// Alpine.js stores and screen component functions.

// ── Global helpers ───────────────────────────────────────────────────────────
window.fmt = function (n) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n || 0);
};
window.mask = function (num) {
  return '****' + String(num).slice(-4);
};
window.genRef = function () {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return 'TRF' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + String(Date.now()).slice(-5);
};

// ── Alpine stores ────────────────────────────────────────────────────────────
document.addEventListener('alpine:init', () => {

  // Router
  Alpine.store('router', {
    path: window.location.hash.slice(1) || '/dashboard',
    navigate(p) { window.location.hash = p; },
    is(p) { return this.path === p; },
    startsWith(p) { return this.path.startsWith(p); }
  });

  window.addEventListener('hashchange', () => {
    const p = window.location.hash.slice(1) || '/dashboard';
    Alpine.store('router').path = p;
    if (!Alpine.store('auth').isAuthenticated && p !== '/login') {
      Alpine.store('router').navigate('/login');
    }
  });

  // Auth (localStorage persistence — no plugin dependency)
  Alpine.store('auth', {
    _u: (() => { try { return JSON.parse(localStorage.getItem('dw-u') || 'null'); } catch { return null; } })(),
    get user()            { return this._u; },
    get isAuthenticated() { return this._u !== null; },
    get currentUser()     { return this._u ? window.__MOCK_DB.users.find(u => u.id === this._u.id) || null : null; },
    login(email, pw) {
      const u = window.__MOCK_DB.users.find(u => u.email === email && u.password === pw);
      if (u) {
        this._u = { id: u.id, name: u.name, email: u.email, kycLevel: u.kycLevel };
        localStorage.setItem('dw-u', JSON.stringify(this._u));
        return true;
      }
      return false;
    },
    logout() {
      this._u = null;
      localStorage.removeItem('dw-u');
      Alpine.store('router').navigate('/login');
    }
  });

  // UI notifications
  Alpine.store('ui', {
    toast: null,
    confirm: null,
    showToast(msg, type = 'success') {
      this.toast = { msg, type };
      setTimeout(() => { this.toast = null; }, 4000);
    },
    showConfirm(msg, onYes) { this.confirm = { msg, onYes }; },
    closeConfirm()          { this.confirm = null; }
  });

  // Mock API (simulated latency 250–550 ms)
  Alpine.store('api', {
    _d() { return new Promise(r => setTimeout(r, 250 + Math.random() * 300)); },

    async getBankAccounts(uid) {
      await this._d();
      return structuredClone(window.__MOCK_DB.bankAccounts.filter(a => a.userId === uid));
    },

    async addBankAccount(uid, data) {
      await this._d();
      // Simulate validation errors for demo scenarios
      if (/wrong/i.test(data.accountHolderName)) {
        const e = new Error(); e.code = 'NAME_MISMATCH'; throw e;
      }
      if (/^0{4}/.test(data.accountNumber)) {
        const e = new Error(); e.code = 'INVALID_ACCOUNT'; throw e;
      }
      if (window.__MOCK_DB.bankAccounts.find(a => a.userId === uid && a.accountNumber === data.accountNumber)) {
        const e = new Error(); e.code = 'DUPLICATE'; throw e;
      }
      const rec = {
        id: 'ba' + Date.now(), userId: uid,
        bankId: data.bankId, bankName: data.bankName,
        accountNumber: data.accountNumber, accountHolderName: data.accountHolderName,
        isDefault: window.__MOCK_DB.bankAccounts.filter(a => a.userId === uid).length === 0,
        linkedAt: new Date().toISOString().slice(0, 10)
      };
      window.__MOCK_DB.bankAccounts.push(rec);
      return structuredClone(rec);
    },

    async removeBankAccount(id) {
      await this._d();
      const i = window.__MOCK_DB.bankAccounts.findIndex(a => a.id === id);
      if (i > -1) window.__MOCK_DB.bankAccounts.splice(i, 1);
    },

    async getTransactions(uid) {
      await this._d();
      return structuredClone(window.__MOCK_DB.transactions.filter(t => t.userId === uid));
    },

    async submitTransfer(uid, data) {
      await this._d();
      const ref = window.genRef();
      const u = window.__MOCK_DB.users.find(u => u.id === uid);
      const tx = {
        id: 'tx' + Date.now(), userId: uid,
        bankName: data.bankName, accountNumber: data.accountNumber,
        accountHolderName: data.accountHolderName,
        amount: data.amount, fee: data.fee, netAmount: data.amount + data.fee,
        status: 'success',
        date: new Date().toISOString().slice(0, 10),
        time: new Date().toTimeString().slice(0, 5),
        reference: ref
      };
      window.__MOCK_DB.transactions.unshift(tx);
      if (u) { u.walletBalance -= (data.amount + data.fee); u.dailyLimitUsed += data.amount; }
      return { reference: ref };
    }
  });
});

// ── Route guard ──────────────────────────────────────────────────────────────
window.appGuard = function () {
  if (!Alpine.store('auth').isAuthenticated) {
    Alpine.store('router').navigate('/login');
  } else if (Alpine.store('router').is('/login') || Alpine.store('router').is('/')) {
    Alpine.store('router').navigate('/dashboard');
  }
};

// ── Component: Login ──────────────────────────────────────────────────────────
window.loginForm = () => ({
  email: '', password: '', showPw: false, loading: false, error: '',
  async submit() {
    this.error = '';
    if (!this.email || !this.password) { this.error = 'Please enter your email and password.'; return; }
    this.loading = true;
    await new Promise(r => setTimeout(r, 700));
    const ok = this.$store.auth.login(this.email, this.password);
    this.loading = false;
    if (ok) { this.$store.router.navigate('/dashboard'); }
    else { this.error = 'Invalid email or password. Please try again.'; }
  }
});

// ── Component: Dashboard ──────────────────────────────────────────────────────
window.dashboard = () => ({
  transactions: [], loading: true,
  get user()      { return this.$store.auth.currentUser; },
  get recentTx()  { return this.transactions.slice(0, 4); },
  get dailyPct()  { const u = this.user; return u ? Math.min(100, (u.dailyLimitUsed / u.dailyLimit) * 100) : 0; },
  async init() {
    if (!this.$store.auth.isAuthenticated) return;
    this.transactions = await this.$store.api.getTransactions(this.$store.auth.user.id);
    this.loading = false;
  },
  statusLabel(s) { return { success: 'Success', failed: 'Failed', reversed: 'Reversed', pending: 'Pending' }[s] || s; },
  badgeCls(s)    { return { success: 'bg-green-100 text-green-700', failed: 'bg-red-100 text-red-700', reversed: 'bg-amber-100 text-amber-700', pending: 'bg-blue-100 text-blue-700' }[s] || 'bg-slate-100 text-slate-600'; },
  f: window.fmt, m: window.mask
});

// ── Component: Linked Accounts ────────────────────────────────────────────────
window.linkedAccounts = () => ({
  accounts: [], loading: true,
  async init() {
    this.accounts = await this.$store.api.getBankAccounts(this.$store.auth.user.id);
    this.loading = false;
  },
  remove(acc) {
    this.$store.ui.showConfirm(
      `Remove ${acc.bankName} account ending ${window.mask(acc.accountNumber)}? This cannot be undone.`,
      async () => {
        await this.$store.api.removeBankAccount(acc.id);
        this.accounts = this.accounts.filter(a => a.id !== acc.id);
        this.$store.ui.closeConfirm();
        this.$store.ui.showToast('Bank account removed.');
      }
    );
  },
  m: window.mask
});

// ── Component: Add Account ────────────────────────────────────────────────────
window.addAccountForm = () => ({
  bankId: '', bankName: '', accountNumber: '', holderName: '',
  loading: false, errors: {},
  get banks() { return window.__MOCK_DB.supportedBanks; },
  validate() {
    this.errors = {};
    if (!this.bankId) this.errors.bank = 'Please select a bank.';
    if (!this.accountNumber) {
      this.errors.num = 'Account number is required.';
    } else if (!/^\d{8,16}$/.test(this.accountNumber)) {
      this.errors.num = 'The account number you entered is invalid. Please check and try again.';
    }
    if (!this.holderName.trim()) this.errors.name = 'Account holder name is required.';
    return !Object.keys(this.errors).length;
  },
  async submit() {
    if (!this.validate()) return;
    this.loading = true;
    try {
      await this.$store.api.addBankAccount(this.$store.auth.user.id, {
        bankId: this.bankId, bankName: this.bankName,
        accountNumber: this.accountNumber, accountHolderName: this.holderName.trim()
      });
      this.$store.ui.showToast('Bank account linked successfully!');
      this.$store.router.navigate('/linked-accounts');
    } catch (e) {
      if (e.code === 'NAME_MISMATCH')    this.errors.name    = "The account name does not match the bank's records. Please verify and re-enter.";
      else if (e.code === 'INVALID_ACCOUNT') this.errors.num = 'The account number you entered is invalid. Please check and try again.';
      else if (e.code === 'DUPLICATE')   this.errors.num     = 'This account is already linked to your wallet.';
      else                               this.errors.general  = 'We could not verify your bank account at this time. Please try again later.';
    }
    this.loading = false;
  }
});

// ── Component: Transfer Flow (steps 1–4) ─────────────────────────────────────
window.transferFlow = () => ({
  step: 1,
  // Step 1
  selAccId: '', amount: '', fee: 0, net: 0, step1Err: '',
  // Step 3 — PIN
  pin: [], pinErr: '', pinAttempts: 0, pinLocked: false, submitting: false,
  // Step 4
  txStatus: '', txRef: '',

  init() {
    // Reset the flow whenever user navigates fresh to /transfer
    this.$watch('$store.router.path', (newP, oldP) => {
      if (newP === '/transfer' && oldP !== '/transfer') this.reset();
    });
  },

  get accounts() {
    const uid = this.$store.auth.user?.id;
    return window.__MOCK_DB.bankAccounts.filter(a => a.userId === uid);
  },
  get selAcc()  { return this.accounts.find(a => a.id === this.selAccId) || null; },
  get userObj() { return this.$store.auth.currentUser; },

  updateFee() {
    const a = parseFloat(this.amount) || 0;
    this.fee = a > 0 ? Math.round((2 + a * 0.005) * 100) / 100 : 0;
    this.net = Math.round((a + this.fee) * 100) / 100;
  },

  validateStep1() {
    const a = parseFloat(this.amount) || 0, u = this.userObj;
    this.step1Err = '';
    if (!this.selAccId)        { this.step1Err = 'Please link a bank account before initiating a transfer.'; return false; }
    if (a <= 0)                { this.step1Err = 'Please enter a valid transfer amount.'; return false; }
    if (a < u.minTransfer)     { this.step1Err = `The minimum transfer amount is ${window.fmt(u.minTransfer)}. Please enter a higher amount.`; return false; }
    if (a > u.perTransactionLimit) { this.step1Err = `This transfer exceeds your single-transfer limit of ${window.fmt(u.perTransactionLimit)}. Please enter a lower amount.`; return false; }
    if (u.dailyLimitUsed + a > u.dailyLimit) { this.step1Err = `You have reached your daily transfer limit of ${window.fmt(u.dailyLimit)}. Try again tomorrow.`; return false; }
    if (u.walletBalance < a + this.fee) { this.step1Err = 'Your wallet balance is insufficient for this transfer. Please top up and try again.'; return false; }
    return true;
  },

  goStep2() { if (this.validateStep1()) this.step = 2; },
  goStep3() { this.pin = []; this.pinErr = ''; this.step = 3; },

  pressKey(k) {
    if (this.pinLocked || this.submitting) return;
    if (k === 'backspace') { this.pin = this.pin.slice(0, -1); return; }
    if (this.pin.length >= 6) return;
    this.pin = [...this.pin, k];
    if (this.pin.length === 6) this.submitPin();
  },

  async submitPin() {
    const uid = this.$store.auth.user.id;
    const u   = window.__MOCK_DB.users.find(u => u.id === uid);
    this.submitting = true;
    await new Promise(r => setTimeout(r, 900));

    if (this.pin.join('') !== u.pin) {
      this.pinAttempts++;
      const rem = 3 - this.pinAttempts;
      this.pin = [];
      if (rem <= 0) {
        this.pinLocked = true;
        this.pinErr = 'Your account has been locked due to multiple incorrect PIN attempts. Please reset your PIN via OTP.';
      } else {
        this.pinErr = `Incorrect PIN. You have ${rem} attempt(s) remaining.`;
      }
      this.submitting = false;
      return;
    }

    try {
      const acc = this.selAcc;
      const res = await this.$store.api.submitTransfer(uid, {
        bankName: acc.bankName, accountNumber: acc.accountNumber,
        accountHolderName: acc.accountHolderName,
        amount: parseFloat(this.amount), fee: this.fee
      });
      this.txRef = res.reference;
      this.txStatus = 'success';
    } catch { this.txStatus = 'failed'; }

    this.submitting = false;
    this.step = 4;
  },

  reset() {
    Object.assign(this, {
      step: 1, selAccId: '', amount: '', fee: 0, net: 0, step1Err: '',
      pin: [], pinErr: '', pinAttempts: 0, pinLocked: false, submitting: false,
      txStatus: '', txRef: ''
    });
  },

  f: window.fmt, m: window.mask
});

// ── Component: Transaction History ───────────────────────────────────────────
window.transactionHistory = () => ({
  transactions: [], loading: true,
  filterStatus: 'all', filterFrom: '', filterTo: '',
  selectedTx: null,
  async init() {
    this.transactions = await this.$store.api.getTransactions(this.$store.auth.user.id);
    this.loading = false;
  },
  get filtered() {
    return this.transactions.filter(tx => {
      if (this.filterStatus !== 'all' && tx.status !== this.filterStatus) return false;
      if (this.filterFrom && tx.date < this.filterFrom) return false;
      if (this.filterTo   && tx.date > this.filterTo)   return false;
      return true;
    });
  },
  statusLabel(s) { return { success: 'Success', failed: 'Failed', reversed: 'Reversed', pending: 'Pending' }[s] || s; },
  badgeCls(s)    { return { success: 'bg-green-100 text-green-700', failed: 'bg-red-100 text-red-700', reversed: 'bg-amber-100 text-amber-700', pending: 'bg-blue-100 text-blue-700' }[s] || 'bg-slate-100 text-slate-600'; },
  f: window.fmt, m: window.mask
});
