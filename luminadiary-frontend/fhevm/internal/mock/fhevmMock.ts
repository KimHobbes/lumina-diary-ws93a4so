//////////////////////////////////////////////////////////////////////////
//
// WARNING!!
// ALWAY USE DYNAMICALLY IMPORT THIS FILE TO AVOID INCLUDING THE ENTIRE 
// FHEVM MOCK LIB IN THE FINAL PRODUCTION BUNDLE!!
//
//////////////////////////////////////////////////////////////////////////

import { JsonRpcProvider, Contract } from "ethers";
import { MockFhevmInstance } from "@fhevm/mock-utils";
import { FhevmInstance } from "../../fhevmTypes";

export const fhevmMockCreateInstance = async (parameters: {
  rpcUrl: string;
  chainId: number;
  metadata: {
    ACLAddress: `0x${string}`;
    InputVerifierAddress: `0x${string}`;
    KMSVerifierAddress: `0x${string}`;
  };
}): Promise<FhevmInstance> => {
  const provider = new JsonRpcProvider(parameters.rpcUrl);

  // Query the InputVerifier contract's EIP712 domain to get the correct verifyingContract
  // This is required for v0.3.0+ compatibility
  const inputVerifierContract = new Contract(
    parameters.metadata.InputVerifierAddress,
    [
      "function eip712Domain() external view returns (bytes1, string, string, uint256, address, bytes32, uint256[])",
    ],
    provider
  );

  // Query both InputVerifier and KMSVerifier contracts' EIP712 domains
  // This is required for v0.3.0+ compatibility
  const kmsVerifierContract = new Contract(
    parameters.metadata.KMSVerifierAddress,
    [
      "function eip712Domain() external view returns (bytes1, string, string, uint256, address, bytes32, uint256[])",
    ],
    provider
  );

  let verifyingContractAddressInputVerification: `0x${string}`;
  let gatewayChainId: number;

  try {
    // Query InputVerifier EIP712 domain
    const inputDomain = await inputVerifierContract.eip712Domain();
    verifyingContractAddressInputVerification = inputDomain[4] as `0x${string}`; // index 4 is verifyingContract
    gatewayChainId = Number(inputDomain[3]); // index 3 is chainId

    // Verify KMSVerifier uses the same gatewayChainId
    const kmsDomain = await kmsVerifierContract.eip712Domain();
    const kmsGatewayChainId = Number(kmsDomain[3]);

    if (gatewayChainId !== kmsGatewayChainId) {
      console.warn(
        `Mock FHEVM: Gateway chainId mismatch. InputVerifier: ${gatewayChainId}, KMSVerifier: ${kmsGatewayChainId}. Using InputVerifier chainId.`
      );
    }

    console.log("Mock FHEVM: Retrieved EIP712 domains", {
      verifyingContract: verifyingContractAddressInputVerification,
      gatewayChainId,
      inputVerifierChainId: gatewayChainId,
      kmsVerifierChainId: kmsGatewayChainId,
    });
  } catch (error) {
    console.warn(
      "Mock FHEVM: Failed to query EIP712 domains, using fallback values",
      error
    );
    verifyingContractAddressInputVerification = parameters.metadata
      .InputVerifierAddress as `0x${string}`;
    // In mock mode, gatewayChainId should match chainId to avoid MetaMask chain swap
    gatewayChainId = parameters.chainId;
  }

  // Create the mock instance using v0.3.0+ API
  // The 4th parameter (properties) is now required
  const instance = await MockFhevmInstance.create(
    provider,
    provider,
    {
      aclContractAddress: parameters.metadata.ACLAddress,
      chainId: parameters.chainId,
      gatewayChainId, // Use the actual gatewayChainId from EIP712 domain
      inputVerifierContractAddress: parameters.metadata.InputVerifierAddress,
      kmsContractAddress: parameters.metadata.KMSVerifierAddress,
      verifyingContractAddressDecryption:
        "0x5ffdaAB0373E62E2ea2944776209aEf29E631A64",
      verifyingContractAddressInputVerification,
    },
    {
      // Required in v0.3.0+: empty objects are sufficient
      inputVerifierProperties: {},
      kmsVerifierProperties: {},
    }
  );

  // Type assertion: MockFhevmInstance → FhevmInstance
  return instance as unknown as FhevmInstance;
};
