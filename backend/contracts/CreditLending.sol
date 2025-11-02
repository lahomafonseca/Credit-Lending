// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint32, externalEuint32, ebool} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title Credit Lending Platform
/// @notice A privacy-preserving credit lending platform using FHEVM
/// @dev All credit data is encrypted and computed in ciphertext
contract CreditLending is ZamaEthereumConfig {
    // User credit data structure
    struct CreditData {
        euint32 monthlyIncome;   // Encrypted monthly income
        euint32 debtRatio;       // Encrypted debt ratio
        euint32 creditScore;     // Encrypted credit score (0-100)
        euint32 loanLimit;       // Encrypted computed loan limit
        bool exists;             // Whether user has submitted data
    }

    // Loan application result structure
    struct LoanApplicationResult {
        bool approved;              // Whether loan is approved
        euint32 suggestedRate;      // Encrypted suggested interest rate (basis points)
        euint32 suggestedPeriod;    // Encrypted suggested repayment period (days)
        string message;             // Result message
    }

    // Loan record structure
    struct LoanRecord {
        euint32 amount;        // Encrypted loan amount
        euint32 interestRate;  // Encrypted interest rate
        euint32 repaymentPeriod; // Encrypted repayment period in days
        uint256 timestamp;     // Loan timestamp
        bool exists;           // Whether loan exists
    }

    // Mapping from user address to credit data
    mapping(address => CreditData) public creditData;
    
    // Mapping from user address to loan records
    mapping(address => LoanRecord) public loans;
    
    // Total number of loans (public for statistics)
    uint256 public totalLoans;

    /// @notice Submit encrypted credit data (monthly income, debt ratio, credit score)
    /// @param encMonthlyIncome Encrypted monthly income
    /// @param encDebtRatio Encrypted debt ratio
    /// @param encCreditScore Encrypted credit score (0-100)
    /// @param inputProof Input proof for verification
    function submitCreditData(
        externalEuint32 encMonthlyIncome,
        externalEuint32 encDebtRatio,
        externalEuint32 encCreditScore,
        bytes calldata inputProof
    ) external {
        // Convert external encrypted values to internal euint32
        euint32 monthlyIncome = FHE.fromExternal(encMonthlyIncome, inputProof);
        euint32 debtRatio = FHE.fromExternal(encDebtRatio, inputProof);
        euint32 creditScore = FHE.fromExternal(encCreditScore, inputProof);

        // Store credit data
        creditData[msg.sender].monthlyIncome = monthlyIncome;
        creditData[msg.sender].debtRatio = debtRatio;
        creditData[msg.sender].creditScore = creditScore;
        creditData[msg.sender].exists = true;

        // Calculate loan limit using the original method:
        // loanLimit = ((monthlyIncome * 0.4) + (creditScore * 0.4) - (debtRatio * 0.2)) * 100
        // Using integer arithmetic: multiply by 10 to avoid decimals
        euint32 incomeWeight = FHE.mul(monthlyIncome, 4); // monthlyIncome * 0.4 * 10
        euint32 scoreWeight = FHE.mul(creditScore, 4); // creditScore * 0.4 * 10
        euint32 debtWeight = FHE.mul(debtRatio, 2); // debtRatio * 0.2 * 10
        
        euint32 baseScore = FHE.add(incomeWeight, scoreWeight);
        baseScore = FHE.sub(baseScore, debtWeight);
        
        // Divide by 10 to get base score, then multiply by 100 to get loan limit
        baseScore = FHE.div(baseScore, 10);
        euint32 limit = FHE.mul(baseScore, 100);
        
        creditData[msg.sender].loanLimit = limit;

        // Allow contract and user to decrypt the credit score and loan limit
        FHE.allowThis(creditData[msg.sender].creditScore);
        FHE.allow(creditData[msg.sender].creditScore, msg.sender);
        
        FHE.allowThis(creditData[msg.sender].loanLimit);
        FHE.allow(creditData[msg.sender].loanLimit, msg.sender);
    }

    /// @notice Apply for a loan with encrypted loan amount
    /// @param encLoanAmount Encrypted loan amount requested
    /// @param inputProof Input proof for verification
    /// @return approved Whether the loan is approved
    /// @return suggestedRate Encrypted suggested interest rate (basis points)
    /// @return suggestedPeriod Encrypted suggested repayment period (days)
    function applyForLoan(
        externalEuint32 encLoanAmount,
        bytes calldata inputProof
    ) external returns (bool approved, euint32 suggestedRate, euint32 suggestedPeriod) {
        require(creditData[msg.sender].exists, "Credit data not submitted");

        // Convert external encrypted loan amount to internal euint32
        euint32 loanAmount = FHE.fromExternal(encLoanAmount, inputProof);
        
        // Ensure loanAmount has proper permissions for comparison and calculation operations
        FHE.allowThis(loanAmount);
        
        // Ensure loanLimit has proper permissions for comparison operation
        // (It should already have permissions from submitCreditData, but we ensure it here)
        FHE.allowThis(creditData[msg.sender].loanLimit);
        
        // Check if loan amount exceeds limit (in encrypted form)
        ebool isWithinLimit = FHE.le(loanAmount, creditData[msg.sender].loanLimit);
        FHE.allowThis(isWithinLimit);
        FHE.allow(isWithinLimit, msg.sender);
        
        // Ensure creditScore has proper permissions for calculation operation
        // (It should already have permissions from submitCreditData, but we ensure it here)
        FHE.allowThis(creditData[msg.sender].creditScore);
        
        // Calculate suggested interest rate: 500 + (100 - creditScore) * 10 + loanAmount / 1000
        euint32 calculatedRate = FHE.add(
            FHE.asEuint32(500),
            FHE.add(
                FHE.mul(FHE.sub(FHE.asEuint32(100), creditData[msg.sender].creditScore), FHE.asEuint32(10)),
                FHE.div(loanAmount, 1000)
            )
        );
        
        // Calculate suggested repayment period: 180 + loanAmount / 100
        euint32 calculatedPeriod = FHE.add(
            FHE.asEuint32(180),
            FHE.div(loanAmount, 100)
        );
        
        // Use FHE.select: if within limit use calculated values, otherwise 0
        euint32 zero = FHE.asEuint32(0);
        suggestedRate = FHE.select(isWithinLimit, calculatedRate, zero);
        suggestedPeriod = FHE.select(isWithinLimit, calculatedPeriod, zero);
        
        // Store loan record
        loans[msg.sender].amount = loanAmount;
        loans[msg.sender].interestRate = suggestedRate;
        loans[msg.sender].repaymentPeriod = suggestedPeriod;
        loans[msg.sender].timestamp = block.timestamp;
        loans[msg.sender].exists = true;
        
        // Allow contract and user to decrypt the results
        FHE.allowThis(loanAmount);
        FHE.allow(loanAmount, msg.sender);
        FHE.allowThis(suggestedRate);
        FHE.allow(suggestedRate, msg.sender);
        FHE.allowThis(suggestedPeriod);
        FHE.allow(suggestedPeriod, msg.sender);

        // Return the encrypted boolean for the caller to decrypt
        approved = false; // This will be determined by decrypting isWithinLimit
        totalLoans++;
    }

    /// @notice Check if loan amount is within limit (returns encrypted boolean)
    /// @param encLoanAmount Encrypted loan amount to check
    /// @param inputProof Input proof for verification
    /// @return isWithinLimit Encrypted boolean indicating if loan is within limit
    function checkLoanLimit(
        externalEuint32 encLoanAmount,
        bytes calldata inputProof
    ) external returns (ebool isWithinLimit) {
        require(creditData[msg.sender].exists, "Credit data not submitted");
        
        euint32 loanAmount = FHE.fromExternal(encLoanAmount, inputProof);
        euint32 loanLimit = creditData[msg.sender].loanLimit;
        
        isWithinLimit = FHE.le(loanAmount, loanLimit);
        
        // Allow contract and user to decrypt the result
        FHE.allowThis(isWithinLimit);
        FHE.allow(isWithinLimit, msg.sender);
    }

    /// @notice Get encrypted monthly income
    /// @return The encrypted monthly income
    function getMonthlyIncome() external view returns (euint32) {
        require(creditData[msg.sender].exists, "Credit data not submitted");
        return creditData[msg.sender].monthlyIncome;
    }

    /// @notice Get encrypted debt ratio
    /// @return The encrypted debt ratio
    function getDebtRatio() external view returns (euint32) {
        require(creditData[msg.sender].exists, "Credit data not submitted");
        return creditData[msg.sender].debtRatio;
    }

    /// @notice Get encrypted credit score
    /// @return The encrypted credit score
    function getCreditScore() external view returns (euint32) {
        require(creditData[msg.sender].exists, "Credit data not submitted");
        return creditData[msg.sender].creditScore;
    }

    /// @notice Get encrypted loan limit
    /// @return The encrypted loan limit
    function getLoanLimit() external view returns (euint32) {
        require(creditData[msg.sender].exists, "Credit data not submitted");
        return creditData[msg.sender].loanLimit;
    }

    /// @notice Get encrypted loan amount
    /// @return The encrypted loan amount
    function getLoanAmount() external view returns (euint32) {
        require(loans[msg.sender].exists, "No loan found");
        return loans[msg.sender].amount;
    }

    /// @notice Get encrypted interest rate
    /// @return The encrypted interest rate
    function getInterestRate() external view returns (euint32) {
        require(loans[msg.sender].exists, "No loan found");
        return loans[msg.sender].interestRate;
    }

    /// @notice Get encrypted repayment period
    /// @return The encrypted repayment period
    function getRepaymentPeriod() external view returns (euint32) {
        require(loans[msg.sender].exists, "No loan found");
        return loans[msg.sender].repaymentPeriod;
    }

    /// @notice Check if user has submitted credit data
    /// @param user User address
    /// @return Whether credit data exists
    function hasCreditData(address user) external view returns (bool) {
        return creditData[user].exists;
    }

    /// @notice Check if user has an active loan
    /// @param user User address
    /// @return Whether loan exists
    function hasLoan(address user) external view returns (bool) {
        return loans[user].exists;
    }
}
