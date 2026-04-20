// Digital Wallet — Transfer to Bank | BA Kit Prototype v1.0
// Mock database: simulates back-end state for demo purposes.
(function () {
  window.__MOCK_DB = {

    users: [
      {
        id: 'u001',
        name: 'John Doe',
        email: 'john.doe@email.com',
        password: 'wallet123',
        pin: '123456',
        walletBalance: 12450.75,
        kycLevel: 2,
        dailyLimitUsed: 1700.00,
        dailyLimit: 10000.00,
        perTransactionLimit: 5000.00,
        minTransfer: 1.00
      }
    ],

    supportedBanks: [
      { id: 'bnk1', name: 'National Commerce Bank' },
      { id: 'bnk2', name: 'Pacific Trust Bank' },
      { id: 'bnk3', name: 'Metro Financial Bank' },
      { id: 'bnk4', name: 'Heritage Savings Bank' },
      { id: 'bnk5', name: 'First City Bank' }
    ],

    // Pre-linked bank accounts for demo user
    bankAccounts: [
      {
        id: 'ba001', userId: 'u001',
        bankId: 'bnk1', bankName: 'National Commerce Bank',
        accountNumber: '4521678923', accountHolderName: 'John A. Doe',
        isDefault: true, linkedAt: '2026-03-15'
      },
      {
        id: 'ba002', userId: 'u001',
        bankId: 'bnk2', bankName: 'Pacific Trust Bank',
        accountNumber: '8834901234', accountHolderName: 'John A. Doe',
        isDefault: false, linkedAt: '2026-04-01'
      }
    ],

    // Pre-seeded transaction history
    transactions: [
      {
        id: 'tx001', userId: 'u001',
        bankName: 'National Commerce Bank', accountNumber: '4521678923', accountHolderName: 'John A. Doe',
        amount: 500.00, fee: 4.50, netAmount: 504.50,
        status: 'success', date: '2026-04-18', time: '14:32', reference: 'TRF20260418001'
      },
      {
        id: 'tx002', userId: 'u001',
        bankName: 'Pacific Trust Bank', accountNumber: '8834901234', accountHolderName: 'John A. Doe',
        amount: 1200.00, fee: 8.00, netAmount: 1208.00,
        status: 'success', date: '2026-04-17', time: '09:15', reference: 'TRF20260417001'
      },
      {
        id: 'tx003', userId: 'u001',
        bankName: 'National Commerce Bank', accountNumber: '4521678923', accountHolderName: 'John A. Doe',
        amount: 2500.00, fee: 14.50, netAmount: 2514.50,
        status: 'success', date: '2026-04-15', time: '16:44', reference: 'TRF20260415001'
      },
      {
        id: 'tx004', userId: 'u001',
        bankName: 'Pacific Trust Bank', accountNumber: '8834901234', accountHolderName: 'John A. Doe',
        amount: 750.00, fee: 5.75, netAmount: 755.75,
        status: 'failed', date: '2026-04-14', time: '11:22', reference: 'TRF20260414001'
      },
      {
        id: 'tx005', userId: 'u001',
        bankName: 'National Commerce Bank', accountNumber: '4521678923', accountHolderName: 'John A. Doe',
        amount: 300.00, fee: 3.50, netAmount: 303.50,
        status: 'reversed', date: '2026-04-10', time: '08:05', reference: 'TRF20260410001'
      }
    ]
  };
})();
