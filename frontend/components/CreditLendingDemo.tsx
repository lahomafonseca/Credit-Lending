"use client";

import { useState } from "react";
import { useFhevm } from "../fhevm/useFhevm";
import { useInMemoryStorage } from "../hooks/useInMemoryStorage";
import { useMetaMaskEthersSigner } from "../hooks/metamask/useMetaMaskEthersSigner";
import { useCreditLending } from "@/hooks/useCreditLending";

export const CreditLendingDemo = () => {
  const { storage: fhevmDecryptionSignatureStorage } = useInMemoryStorage();
  const {
    provider,
    chainId,
    accounts,
    isConnected,
    connect,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
    initialMockChains,
  } = useMetaMaskEthersSigner();

  const {
    instance: fhevmInstance,
    status: fhevmStatus,
    error: fhevmError,
  } = useFhevm({
    provider,
    chainId,
    initialMockChains,
    enabled: true,
  });

  const creditLending = useCreditLending({
    instance: fhevmInstance,
    fhevmDecryptionSignatureStorage,
    eip1193Provider: provider,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  });

  const [monthlyIncome, setMonthlyIncome] = useState<number>(50000);
  const [debtRatio, setDebtRatio] = useState<number>(30);
  const [creditScore, setCreditScore] = useState<number>(75);
  const [loanAmount, setLoanAmount] = useState<number>(10000);
  const [showApplicationForm, setShowApplicationForm] = useState<boolean>(true);

  const primaryButtonClass =
    "w-full px-6 py-3 font-semibold text-white bg-red-800 rounded-lg shadow-md " +
    "transition-all duration-200 hover:bg-red-900 active:bg-red-950 " +
    "focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-offset-2 " +
    "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-red-800";

  const secondaryButtonClass =
    "px-4 py-2 font-medium text-red-800 bg-white border-2 border-red-800 rounded-lg " +
    "transition-all duration-200 hover:bg-red-50 active:bg-red-100 " +
    "focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-offset-2 " +
    "disabled:opacity-50 disabled:cursor-not-allowed";

  const inputClass = "w-full px-4 py-3 text-gray-900 bg-white border-2 border-gray-300 rounded-lg " +
    "focus:border-red-800 focus:ring-2 focus:ring-red-200 focus:outline-none " +
    "transition-colors duration-200";
  const isProcessing = creditLending.isSubmitting || creditLending.isRequestingLoan;

  if (!isConnected) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-8">
        <div className="max-w-md w-full text-center">
          <div className="mb-8">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-red-800 rounded-full mb-4">
              <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Secure Credit Platform</h1>
            <p className="text-gray-600">Privacy-preserving loan assessment using FHE technology</p>
          </div>
          <button
            className={primaryButtonClass}
            onClick={connect}
          >
            Connect MetaMask Wallet
          </button>
        </div>
      </div>
    );
  }

  if (chainId !== undefined && creditLending.isDeployed === false) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-8">
        <div className="max-w-md w-full">
          <div className="bg-red-50 border-2 border-red-800 rounded-lg p-6 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-red-800 rounded-full mb-4">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-red-900 mb-2">Contract Not Deployed</h2>
            <p className="text-red-800">
              The Credit Lending contract is not deployed on chain ID {chainId}.
              Please switch to a supported network.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="bg-red-800 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center">
              <svg className="w-7 h-7 text-red-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl font-bold">Secure Credit Platform</h1>
              <p className="text-red-100 text-sm">Privacy-preserving loan assessment</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
            <div className="bg-red-900 rounded-lg p-4">
              <p className="text-red-200 text-xs mb-1">Network</p>
              <p className="font-mono font-semibold">Chain {chainId}</p>
            </div>
            <div className="bg-red-900 rounded-lg p-4">
              <p className="text-red-200 text-xs mb-1">Wallet Address</p>
              <p className="font-mono text-sm truncate">{accounts?.[0]}</p>
            </div>
            <div className="bg-red-900 rounded-lg p-4">
              <p className="text-red-200 text-xs mb-1">Status</p>
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${creditLending.hasLoan ? 'bg-yellow-400' : 'bg-green-400'}`}></div>
                <p className="font-semibold">{creditLending.hasLoan ? 'Loan Active' : 'Ready'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Application Form */}
        {showApplicationForm && !isProcessing && (
          <div className="bg-white border-2 border-gray-200 rounded-xl shadow-lg overflow-hidden">
            <div className="bg-yellow-600 px-6 py-4">
              <h2 className="text-xl font-bold text-white">Loan Application</h2>
              <p className="text-yellow-100 text-sm mt-1">Submit your financial information to get instant loan assessment</p>
            </div>
            
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Monthly Income ($)
                  </label>
                  <input
                    type="number"
                    value={monthlyIncome}
                    onChange={(e) => setMonthlyIncome(Number(e.target.value))}
                    className={inputClass}
                    placeholder="50000"
                  />
                  <p className="text-xs text-gray-500 mt-1">Your gross monthly income</p>
                </div>
                
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Debt Ratio (%)
                  </label>
                  <input
                    type="number"
                    value={debtRatio}
                    onChange={(e) => setDebtRatio(Number(e.target.value))}
                    className={inputClass}
                    placeholder="30"
                  />
                  <p className="text-xs text-gray-500 mt-1">Percentage of income to debt</p>
                </div>
                
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Credit Score
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={creditScore}
                    onChange={(e) => setCreditScore(Number(e.target.value))}
                    className={inputClass}
                    placeholder="75"
                  />
                  <p className="text-xs text-gray-500 mt-1">Score from 0 to 100</p>
                </div>
                
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Loan Amount ($)
                  </label>
                  <input
                    type="number"
                    value={loanAmount}
                    onChange={(e) => setLoanAmount(Number(e.target.value))}
                    className={inputClass}
                    placeholder="10000"
                  />
                  <p className="text-xs text-gray-500 mt-1">Requested loan amount</p>
                </div>
              </div>

              <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <div className="flex gap-3">
                  <svg className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <p className="text-sm font-semibold text-yellow-900">Encrypted Processing</p>
                    <p className="text-sm text-yellow-800 mt-1">
                      All your data is encrypted using FHE technology. The platform calculates your loan eligibility, 
                      interest rate, and repayment period without exposing your sensitive information.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <button
                  className={primaryButtonClass}
                  disabled={creditLending.isSubmitting || creditLending.isRequestingLoan}
                  onClick={async () => {
                    await creditLending.submitCreditDataAndApplyForLoan(
                      monthlyIncome,
                      debtRatio,
                      creditScore,
                      loanAmount
                    );
                    setShowApplicationForm(false);
                  }}
                >
                  {(creditLending.isSubmitting || creditLending.isRequestingLoan) ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Processing Application...
                    </span>
                  ) : 'Submit Application'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Loan Results */}
        {creditLending.hasLoan && !showApplicationForm && !isProcessing && (
          <div className="bg-white border-2 border-gray-200 rounded-xl shadow-lg overflow-hidden">
            <div className="bg-red-800 px-6 py-4">
              <h2 className="text-xl font-bold text-white">Loan Assessment Results</h2>
              <p className="text-red-100 text-sm mt-1">Your encrypted loan information is ready for decryption</p>
            </div>
            
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {/* Loan Amount */}
                <div className="bg-gray-50 rounded-lg p-5 border-2 border-gray-200">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-8 h-8 bg-yellow-600 rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <h3 className="font-bold text-gray-900">Loan Amount</h3>
                  </div>
                  
                  <div className="bg-white rounded border border-gray-200 p-3 mb-3">
                    <p className="text-xs text-gray-500 mb-1">Encrypted Handle</p>
                    <p className="font-mono text-xs text-gray-700 break-all">
                      {creditLending.loanAmountHandle || "Loading..."}
                    </p>
                  </div>
                  
                  {creditLending.clearLoanAmount !== undefined && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-3">
                      <p className="text-xs text-green-700 mb-1">Decrypted Value</p>
                      <p className="text-2xl font-bold text-green-900">${String(creditLending.clearLoanAmount)}</p>
                    </div>
                  )}
                  
                  <button
                    className={secondaryButtonClass + " w-full"}
                    disabled={!creditLending.loanAmountHandle || creditLending.isDecrypting}
                    onClick={creditLending.decryptLoanAmount}
                  >
                    {creditLending.isDecrypting ? 'Decrypting...' : 'Decrypt Amount'}
                  </button>
                </div>

                {/* Loan Limit */}
                <div className="bg-gray-50 rounded-lg p-5 border-2 border-gray-200">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-8 h-8 bg-yellow-600 rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <h3 className="font-bold text-gray-900">Loan Limit</h3>
                  </div>
                  
                  <div className="bg-white rounded border border-gray-200 p-3 mb-3">
                    <p className="text-xs text-gray-500 mb-1">Encrypted Handle</p>
                    <p className="font-mono text-xs text-gray-700 break-all">
                      {creditLending.loanLimitHandle || "Loading..."}
                    </p>
                  </div>
                  
                  {creditLending.clearLoanLimit !== undefined && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-3">
                      <p className="text-xs text-green-700 mb-1">Decrypted Value</p>
                      <p className="text-2xl font-bold text-green-900">${String(creditLending.clearLoanLimit)}</p>
                    </div>
                  )}
                  
                  <button
                    className={secondaryButtonClass + " w-full"}
                    disabled={!creditLending.loanLimitHandle || creditLending.isDecrypting}
                    onClick={creditLending.decryptLoanLimit}
                  >
                    {creditLending.isDecrypting ? 'Decrypting...' : 'Decrypt Loan Limit'}
                  </button>
                </div>

                {/* Interest Rate */}
                <div className="bg-gray-50 rounded-lg p-5 border-2 border-gray-200">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-8 h-8 bg-yellow-600 rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                    </div>
                    <h3 className="font-bold text-gray-900">Interest Rate</h3>
                  </div>
                  
                  <div className="bg-white rounded border border-gray-200 p-3 mb-3">
                    <p className="text-xs text-gray-500 mb-1">Encrypted Handle</p>
                    <p className="font-mono text-xs text-gray-700 break-all">
                      {creditLending.interestRateHandle || "Loading..."}
                    </p>
                  </div>
                  
                  {creditLending.clearInterestRate !== undefined && (
                    <div className={`${creditLending.clearInterestRate === BigInt(0) ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'} border rounded-lg p-3 mb-3`}>
                      <p className={`text-xs ${creditLending.clearInterestRate === BigInt(0) ? 'text-red-700' : 'text-green-700'} mb-1`}>
                        {creditLending.clearInterestRate === BigInt(0) ? 'Application Status' : 'Decrypted Value'}
                      </p>
                      {creditLending.clearInterestRate === BigInt(0) ? (
                        <div>
                          <p className="text-lg font-bold text-red-900">REJECTED</p>
                          <p className="text-xs text-red-800 mt-1">Loan amount exceeds your credit limit</p>
                        </div>
                      ) : (
                        <p className="text-2xl font-bold text-green-900">
                          {(() => {
                            const v = Number(creditLending.clearInterestRate);
                            return `${(v / 100).toLocaleString(undefined, { maximumFractionDigits: 2 })}%`;
                          })()}
                        </p>
                      )}
                    </div>
                  )}
                  
                  <button
                    className={secondaryButtonClass + " w-full"}
                    disabled={!creditLending.interestRateHandle || creditLending.isDecrypting}
                    onClick={creditLending.decryptInterestRate}
                  >
                    {creditLending.isDecrypting ? 'Decrypting...' : 'Decrypt Rate'}
                  </button>
                </div>

                {/* Repayment Period */}
                <div className="bg-gray-50 rounded-lg p-5 border-2 border-gray-200">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-8 h-8 bg-yellow-600 rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <h3 className="font-bold text-gray-900">Repayment Period</h3>
                  </div>
                  
                  <div className="bg-white rounded border border-gray-200 p-3 mb-3">
                    <p className="text-xs text-gray-500 mb-1">Encrypted Handle</p>
                    <p className="font-mono text-xs text-gray-700 break-all">
                      {creditLending.repaymentPeriodHandle || "Loading..."}
                    </p>
                  </div>
                  
                  {creditLending.clearRepaymentPeriod !== undefined && (
                    <div className={`${creditLending.clearRepaymentPeriod === BigInt(0) ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'} border rounded-lg p-3 mb-3`}>
                      <p className={`text-xs ${creditLending.clearRepaymentPeriod === BigInt(0) ? 'text-red-700' : 'text-green-700'} mb-1`}>
                        {creditLending.clearRepaymentPeriod === BigInt(0) ? 'Application Status' : 'Decrypted Value'}
                      </p>
                      {creditLending.clearRepaymentPeriod === BigInt(0) ? (
                        <div>
                          <p className="text-lg font-bold text-red-900">REJECTED</p>
                          <p className="text-xs text-red-800 mt-1">Loan amount exceeds your credit limit</p>
                        </div>
                      ) : (
                        <p className="text-2xl font-bold text-green-900">{String(creditLending.clearRepaymentPeriod)} days</p>
                      )}
                    </div>
                  )}
                  
                  <button
                    className={secondaryButtonClass + " w-full"}
                    disabled={!creditLending.repaymentPeriodHandle || creditLending.isDecrypting}
                    onClick={creditLending.decryptRepaymentPeriod}
                  >
                    {creditLending.isDecrypting ? 'Decrypting...' : 'Decrypt Period'}
                  </button>
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  className="px-6 py-3 font-semibold text-red-800 bg-white border-2 border-red-800 rounded-lg hover:bg-red-50 transition-colors"
                  onClick={() => {
                    creditLending.resetLoan();
                    setShowApplicationForm(true);
                  }}
                >
                  ← Submit New Application
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Status Panel */}
        <div className="mt-6 bg-gray-50 border border-gray-200 rounded-lg p-6">
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                creditLending.message?.includes('failed') || creditLending.message?.includes('error') 
                  ? 'bg-red-100' 
                  : creditLending.message?.includes('submitted') || creditLending.message?.includes('Success')
                  ? 'bg-green-100'
                  : 'bg-yellow-100'
              }`}>
                <svg className={`w-6 h-6 ${
                  creditLending.message?.includes('failed') || creditLending.message?.includes('error')
                    ? 'text-red-600'
                    : creditLending.message?.includes('submitted') || creditLending.message?.includes('Success')
                    ? 'text-green-600'
                    : 'text-yellow-600'
                }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-semibold text-gray-900 mb-1">System Status</h3>
              <p className="text-sm text-gray-700 break-words">
                {creditLending.message || "Ready to process your loan application"}
              </p>
              {fhevmError && (
                <div className="mt-2 text-sm text-red-600">
                  Error: {fhevmError.message}
                </div>
              )}
              <div className="mt-2 flex items-center gap-4 text-xs text-gray-500">
                <span>FHEVM: {fhevmStatus}</span>
                <span>•</span>
                <span>Contract: {creditLending.contractAddress?.substring(0, 10)}...</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
