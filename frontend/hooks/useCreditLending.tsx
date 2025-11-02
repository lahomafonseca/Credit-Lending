"use client";

import { ethers } from "ethers";
import {
  RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { FhevmInstance } from "@/fhevm/fhevmTypes";
import { FhevmDecryptionSignature } from "@/fhevm/FhevmDecryptionSignature";
import { GenericStringStorage } from "@/fhevm/GenericStringStorage";

import { CreditLendingAddresses } from "@/abi/CreditLendingAddresses";
import { CreditLendingABI } from "@/abi/CreditLendingABI";

export type ClearValueType = {
  handle: string;
  clear: string | bigint | boolean;
};

type CreditLendingInfoType = {
  abi: typeof CreditLendingABI.abi;
  address?: `0x${string}`;
  chainId?: number;
  chainName?: string;
};

function getCreditLendingByChainId(
  chainId: number | undefined
): CreditLendingInfoType {
  if (!chainId) {
    return { abi: CreditLendingABI.abi };
  }

  const entry =
    CreditLendingAddresses[chainId.toString() as keyof typeof CreditLendingAddresses];

  if (!entry || !entry.address || entry.address === ethers.ZeroAddress) {
    return { abi: CreditLendingABI.abi, chainId };
  }

  return {
    address: entry.address as `0x${string}` | undefined,
    chainId: entry.chainId ?? chainId,
    chainName: entry.chainName,
    abi: CreditLendingABI.abi,
  };
}

export const useCreditLending = (parameters: {
  instance: FhevmInstance | undefined;
  fhevmDecryptionSignatureStorage: GenericStringStorage;
  eip1193Provider: ethers.Eip1193Provider | undefined;
  chainId: number | undefined;
  ethersSigner: ethers.JsonRpcSigner | undefined;
  ethersReadonlyProvider: ethers.ContractRunner | undefined;
  sameChain: RefObject<(chainId: number | undefined) => boolean>;
  sameSigner: RefObject<
    (ethersSigner: ethers.JsonRpcSigner | undefined) => boolean
  >;
}) => {
  const {
    instance,
    fhevmDecryptionSignatureStorage,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  } = parameters;

  // States
  const [creditScoreHandle, setCreditScoreHandle] = useState<`0x${string}` | undefined>(undefined);
  const [loanLimitHandle, setLoanLimitHandle] = useState<`0x${string}` | undefined>(undefined);
  const [loanAmountHandle, setLoanAmountHandle] = useState<`0x${string}` | undefined>(undefined);
  const [interestRateHandle, setInterestRateHandle] = useState<`0x${string}` | undefined>(undefined);
  const [repaymentPeriodHandle, setRepaymentPeriodHandle] = useState<`0x${string}` | undefined>(undefined);
  
  const [clearCreditScore, setClearCreditScore] = useState<ClearValueType | undefined>(undefined);
  const [clearLoanLimit, setClearLoanLimit] = useState<ClearValueType | undefined>(undefined);
  const [clearLoanAmount, setClearLoanAmount] = useState<ClearValueType | undefined>(undefined);
  const [clearInterestRate, setClearInterestRate] = useState<ClearValueType | undefined>(undefined);
  const [clearRepaymentPeriod, setClearRepaymentPeriod] = useState<ClearValueType | undefined>(undefined);
  
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isRequestingLoan, setIsRequestingLoan] = useState<boolean>(false);
  const [isDecrypting, setIsDecrypting] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [message, setMessage] = useState<string>("");
  const [hasCreditData, setHasCreditData] = useState<boolean>(false);
  const [hasLoan, setHasLoan] = useState<boolean>(false);

  const creditLendingRef = useRef<CreditLendingInfoType | undefined>(undefined);
  const isSubmittingRef = useRef<boolean>(false);
  const isRequestingLoanRef = useRef<boolean>(false);
  const isDecryptingRef = useRef<boolean>(false);
  const isRefreshingRef = useRef<boolean>(false);

  const creditLending = useMemo(() => {
    const c = getCreditLendingByChainId(chainId);
    creditLendingRef.current = c;
    // Only show message if chainId is defined and no address is configured
    if (chainId !== undefined && !c.address) {
      setMessage(`CreditLending deployment not found for chainId=${chainId}.`);
    } else if (c.address) {
      setMessage(""); // Clear message if address exists
    }
    return c;
  }, [chainId]);

  const isDeployed = useMemo(() => {
    if (!creditLending) {
      return undefined;
    }
    return (Boolean(creditLending.address) && creditLending.address !== ethers.ZeroAddress);
  }, [creditLending]);

  // Check if user has credit data
  const checkCreditData = useCallback(async () => {
    if (!creditLending.address || !ethersReadonlyProvider || !ethersSigner) {
      return;
    }

    try {
      const contract = new ethers.Contract(
        creditLending.address,
        creditLending.abi,
        ethersReadonlyProvider
      );
      const userAddress = await ethersSigner.getAddress();
      const exists = await contract.hasCreditData(userAddress);
      setHasCreditData(exists);
    } catch (e) {
      console.error("Error checking credit data:", e);
    }
  }, [creditLending.address, creditLending.abi, ethersReadonlyProvider, ethersSigner]);

  // Check if user has loan
  const checkLoan = useCallback(async () => {
    if (!creditLending.address || !ethersReadonlyProvider || !ethersSigner) {
      return;
    }

    try {
      const contract = new ethers.Contract(
        creditLending.address,
        creditLending.abi,
        ethersReadonlyProvider
      );
      const userAddress = await ethersSigner.getAddress();
      const exists = await contract.hasLoan(userAddress);
      setHasLoan(exists);
    } catch (e) {
      console.error("Error checking loan:", e);
    }
  }, [creditLending.address, creditLending.abi, ethersReadonlyProvider, ethersSigner]);

  useEffect(() => {
    if (isDeployed && ethersSigner) {
      checkCreditData();
      checkLoan();
    }
  }, [isDeployed, ethersSigner, checkCreditData, checkLoan]);

  // Refresh handles
  const refreshHandles = useCallback(async () => {
    if (isRefreshingRef.current) {
      return;
    }

    if (
      !creditLendingRef.current ||
      !creditLendingRef.current?.chainId ||
      !creditLendingRef.current?.address ||
      !hasCreditData ||
      !ethersSigner
    ) {
      return;
    }

    isRefreshingRef.current = true;
    setIsRefreshing(true);

    const thisChainId = creditLendingRef.current.chainId;
    const thisContractAddress = creditLendingRef.current.address;

    const contract = new ethers.Contract(
      thisContractAddress,
      creditLendingRef.current.abi,
      ethersSigner
    );

    try {
      const [scoreHandle, limitHandle] = await Promise.all([
        contract.getCreditScore(),
        contract.getLoanLimit(),
      ]);

      if (sameChain.current(thisChainId) && thisContractAddress === creditLendingRef.current?.address) {
        setCreditScoreHandle(scoreHandle as `0x${string}`);
        setLoanLimitHandle(limitHandle as `0x${string}`);
      }

      // Check if loan exists directly instead of relying on hasLoan state
      // This ensures we get the handles even if the state hasn't updated yet
      const userAddress = await ethersSigner.getAddress();
      const loanExists = await contract.hasLoan(userAddress);
      
      if (loanExists) {
        const [amountHandle, interestHandle, periodHandle] = await Promise.all([
          contract.getLoanAmount(),
          contract.getInterestRate(),
          contract.getRepaymentPeriod(),
        ]);

        if (sameChain.current(thisChainId) && thisContractAddress === creditLendingRef.current?.address) {
          setLoanAmountHandle(amountHandle as `0x${string}`);
          setInterestRateHandle(interestHandle as `0x${string}`);
          setRepaymentPeriodHandle(periodHandle as `0x${string}`);
        }
      }
    } catch (e) {
      setMessage("Failed to refresh handles: " + e);
    } finally {
      isRefreshingRef.current = false;
      setIsRefreshing(false);
    }
  }, [ethersReadonlyProvider, sameChain, hasCreditData, ethersSigner]);

  useEffect(() => {
    if (hasCreditData) {
      refreshHandles();
    }
  }, [hasCreditData, hasLoan, refreshHandles]);

  // Submit credit data
  const submitCreditData = useCallback(
    async (monthlyIncome: number, debtRatio: number, creditScore: number) => {
      if (isSubmittingRef.current) {
        return;
      }

      if (!creditLending.address || !instance || !ethersSigner) {
        return;
      }

      const thisChainId = chainId;
      const thisContractAddress = creditLending.address;
      const thisEthersSigner = ethersSigner;
      const contract = new ethers.Contract(
        thisContractAddress,
        creditLending.abi,
        thisEthersSigner
      );

      isSubmittingRef.current = true;
      setIsSubmitting(true);
      setMessage("Submitting credit data...");

      const run = async () => {
        await new Promise((resolve) => setTimeout(resolve, 100));

        const isStale = () =>
          thisContractAddress !== creditLendingRef.current?.address ||
          !sameChain.current(thisChainId) ||
          !sameSigner.current(thisEthersSigner);

        try {
          const input = instance.createEncryptedInput(
            thisContractAddress,
            thisEthersSigner.address
          );
          input.add32(monthlyIncome);
          input.add32(debtRatio);
          input.add32(creditScore);

          const enc = await input.encrypt();

          if (isStale()) {
            setMessage("Operation cancelled");
            return;
          }

          setMessage("Calling submitCreditData...");

          const tx: ethers.TransactionResponse = await contract.submitCreditData(
            enc.handles[0],
            enc.handles[1],
            enc.handles[2],
            enc.inputProof
          );

          setMessage(`Waiting for tx: ${tx.hash}...`);

          const receipt = await tx.wait();

          setMessage(`Credit data submitted! Status: ${receipt?.status}`);

          if (isStale()) {
            return;
          }

          await checkCreditData();
          await refreshHandles();
        } catch (e: any) {
          setMessage(`Submit failed: ${e.message || e}`);
        } finally {
          isSubmittingRef.current = false;
          setIsSubmitting(false);
        }
      };

      run();
    },
    [
      ethersSigner,
      creditLending.address,
      creditLending.abi,
      instance,
      chainId,
      sameChain,
      sameSigner,
      checkCreditData,
      refreshHandles,
    ]
  );

  // Apply for loan
  const applyForLoan = useCallback(
    async (loanAmount: number) => {
      if (isRequestingLoanRef.current) {
        return;
      }

      if (!creditLending.address || !instance || !ethersSigner || !hasCreditData) {
        return;
      }

      const thisChainId = chainId;
      const thisContractAddress = creditLending.address;
      const thisEthersSigner = ethersSigner;
      const contract = new ethers.Contract(
        thisContractAddress,
        creditLending.abi,
        thisEthersSigner
      );

      isRequestingLoanRef.current = true;
      setIsRequestingLoan(true);
      setMessage("Applying for loan...");

      const run = async () => {
        await new Promise((resolve) => setTimeout(resolve, 100));

        const isStale = () =>
          thisContractAddress !== creditLendingRef.current?.address ||
          !sameChain.current(thisChainId) ||
          !sameSigner.current(thisEthersSigner);

        try {
          const input = instance.createEncryptedInput(
            thisContractAddress,
            thisEthersSigner.address
          );
          input.add32(loanAmount);

          const enc = await input.encrypt();

          if (isStale()) {
            setMessage("Operation cancelled");
            return;
          }

          setMessage("Calling applyForLoan...");

          const tx: ethers.TransactionResponse = await contract.applyForLoan(
            enc.handles[0],
            enc.inputProof
          );

          setMessage(`Waiting for tx: ${tx.hash}...`);

          const receipt = await tx.wait();

          setMessage(`Loan application submitted! Status: ${receipt?.status}`);

          if (isStale()) {
            return;
          }

          await checkLoan();
          await refreshHandles();
        } catch (e: any) {
          setMessage(`Loan application failed: ${e.message || e}`);
        } finally {
          isRequestingLoanRef.current = false;
          setIsRequestingLoan(false);
        }
      };

      run();
    },
    [
      ethersSigner,
      creditLending.address,
      creditLending.abi,
      instance,
      chainId,
      sameChain,
      sameSigner,
      hasCreditData,
      checkLoan,
      refreshHandles,
    ]
  );

  // Decrypt function
  const decryptHandle = useCallback(
    async (handle: `0x${string}` | undefined, setClearValue: (value: ClearValueType | undefined) => void) => {
      if (isDecryptingRef.current || !handle) {
        return;
      }

      if (!creditLending.address || !instance || !ethersSigner) {
        return;
      }

      if (handle === ethers.ZeroHash) {
        setClearValue({ handle, clear: BigInt(0) });
        return;
      }

      const thisChainId = chainId;
      const thisContractAddress = creditLending.address;
      const thisCountHandle = handle;
      const thisEthersSigner = ethersSigner;

      isDecryptingRef.current = true;
      setIsDecrypting(true);
      setMessage("Starting decryption...");

      const run = async () => {
        const isStale = () =>
          thisContractAddress !== creditLendingRef.current?.address ||
          !sameChain.current(thisChainId) ||
          !sameSigner.current(thisEthersSigner);

        try {
          const sig: FhevmDecryptionSignature | null =
            await FhevmDecryptionSignature.loadOrSign(
              instance,
              [creditLending.address as `0x${string}`],
              ethersSigner,
              fhevmDecryptionSignatureStorage
            );

          if (!sig) {
            setMessage("Unable to build FHEVM decryption signature");
            return;
          }

          if (isStale()) {
            setMessage("Decryption cancelled");
            return;
          }

          setMessage("Calling FHEVM userDecrypt...");

          const res = await instance.userDecrypt(
            [{ handle: thisCountHandle, contractAddress: thisContractAddress }],
            sig.privateKey,
            sig.publicKey,
            sig.signature,
            sig.contractAddresses,
            sig.userAddress,
            sig.startTimestamp,
            sig.durationDays
          );

          setMessage("Decryption completed!");

          if (isStale()) {
            return;
          }

          setClearValue({ handle: thisCountHandle, clear: res[thisCountHandle] });
        } catch (e: any) {
          setMessage(`Decryption failed: ${e.message || e}`);
        } finally {
          isDecryptingRef.current = false;
          setIsDecrypting(false);
        }
      };

      run();
    },
    [
      fhevmDecryptionSignatureStorage,
      ethersSigner,
      creditLending.address,
      instance,
      chainId,
      sameChain,
      sameSigner,
    ]
  );

  const decryptCreditScore = useCallback(() => {
    decryptHandle(creditScoreHandle, setClearCreditScore);
  }, [creditScoreHandle, decryptHandle]);

  const decryptLoanLimit = useCallback(() => {
    decryptHandle(loanLimitHandle, setClearLoanLimit);
  }, [loanLimitHandle, decryptHandle]);

  const decryptLoanAmount = useCallback(() => {
    decryptHandle(loanAmountHandle, setClearLoanAmount);
  }, [loanAmountHandle, decryptHandle]);

  const decryptInterestRate = useCallback(() => {
    decryptHandle(interestRateHandle, setClearInterestRate);
  }, [interestRateHandle, decryptHandle]);

  const decryptRepaymentPeriod = useCallback(() => {
    decryptHandle(repaymentPeriodHandle, setClearRepaymentPeriod);
  }, [repaymentPeriodHandle, decryptHandle]);

  // Reset loan and credit data to return to input form
  const resetLoan = useCallback(() => {
    setHasLoan(false);
    setHasCreditData(false);
    setLoanAmountHandle(undefined);
    setInterestRateHandle(undefined);
    setRepaymentPeriodHandle(undefined);
    setCreditScoreHandle(undefined);
    setLoanLimitHandle(undefined);
    setClearLoanAmount(undefined);
    setClearInterestRate(undefined);
    setClearRepaymentPeriod(undefined);
    setClearCreditScore(undefined);
    setClearLoanLimit(undefined);
    setMessage("Reset to input form");
  }, []);

  // Submit credit data and apply for loan in one operation
  const submitCreditDataAndApplyForLoan = useCallback(
    async (monthlyIncome: number, debtRatio: number, creditScore: number, loanAmount: number) => {
      if (isSubmittingRef.current || isRequestingLoanRef.current) {
        return;
      }

      if (!creditLending.address || !instance || !ethersSigner) {
        return;
      }

      const thisChainId = chainId;
      const thisContractAddress = creditLending.address;
      const thisEthersSigner = ethersSigner;
      const contract = new ethers.Contract(
        thisContractAddress,
        creditLending.abi,
        thisEthersSigner
      );

      isSubmittingRef.current = true;
      setIsSubmitting(true);
      setMessage("Submitting credit data and applying for loan...");

      const run = async () => {
        await new Promise((resolve) => setTimeout(resolve, 100));

        const isStale = () =>
          thisContractAddress !== creditLendingRef.current?.address ||
          !sameChain.current(thisChainId) ||
          !sameSigner.current(thisEthersSigner);

        try {
          // Step 1: Submit credit data
          const input1 = instance.createEncryptedInput(
            thisContractAddress,
            thisEthersSigner.address
          );
          input1.add32(monthlyIncome);
          input1.add32(debtRatio);
          input1.add32(creditScore);

          const enc1 = await input1.encrypt();

          if (isStale()) {
            setMessage("Operation cancelled");
            return;
          }

          setMessage("Calling submitCreditData...");

          const tx1: ethers.TransactionResponse = await contract.submitCreditData(
            enc1.handles[0],
            enc1.handles[1],
            enc1.handles[2],
            enc1.inputProof
          );

          setMessage(`Waiting for credit data tx: ${tx1.hash}...`);

          const receipt1 = await tx1.wait();

          setMessage(`Credit data submitted! Applying for loan...`);

          if (isStale()) {
            return;
          }

          // Wait for state to update
          await checkCreditData();
          await new Promise((resolve) => setTimeout(resolve, 500));

          // Step 2: Apply for loan
          const input2 = instance.createEncryptedInput(
            thisContractAddress,
            thisEthersSigner.address
          );
          input2.add32(loanAmount);

          const enc2 = await input2.encrypt();

          if (isStale()) {
            setMessage("Operation cancelled");
            return;
          }

          setMessage("Calling applyForLoan...");

          const tx2: ethers.TransactionResponse = await contract.applyForLoan(
            enc2.handles[0],
            enc2.inputProof
          );

          setMessage(`Waiting for loan application tx: ${tx2.hash}...`);

          const receipt2 = await tx2.wait();

          setMessage(`Loan application submitted! Status: ${receipt2?.status}`);

          if (isStale()) {
            return;
          }

          await checkLoan();
          await refreshHandles();
        } catch (e: any) {
          setMessage(`Operation failed: ${e.message || e}`);
        } finally {
          isSubmittingRef.current = false;
          setIsSubmitting(false);
        }
      };

      run();
    },
    [
      ethersSigner,
      creditLending.address,
      creditLending.abi,
      instance,
      chainId,
      sameChain,
      sameSigner,
      checkCreditData,
      checkLoan,
      refreshHandles,
    ]
  );

  return {
    contractAddress: creditLending.address,
    isDeployed,
    hasCreditData,
    hasLoan,
    submitCreditData,
    applyForLoan,
    submitCreditDataAndApplyForLoan,
    resetLoan,
    refreshHandles,
    decryptCreditScore,
    decryptLoanLimit,
    decryptLoanAmount,
    decryptInterestRate,
    decryptRepaymentPeriod,
    isSubmitting,
    isRequestingLoan,
    isDecrypting,
    isRefreshing,
    message,
    creditScoreHandle,
    loanLimitHandle,
    loanAmountHandle,
    interestRateHandle,
    repaymentPeriodHandle,
    clearCreditScore: clearCreditScore?.clear,
    clearLoanLimit: clearLoanLimit?.clear,
    clearLoanAmount: clearLoanAmount?.clear,
    clearInterestRate: clearInterestRate?.clear,
    clearRepaymentPeriod: clearRepaymentPeriod?.clear,
  };
};

