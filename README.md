# Lumina Diary

A privacy-preserving diary application built with Fully Homomorphic Encryption (FHE) technology. Lumina Diary allows users to record their daily thoughts, moods, and habits while keeping all sensitive data encrypted on-chain.

## Features

- 🔒 **Fully Encrypted**: All diary entries, mood records, and habit activities are encrypted using FHEVM
- 📝 **Private Diary**: Write and store encrypted diary entries on-chain
- 😊 **Mood Tracking**: Record and analyze your daily moods with encrypted data
- 🎯 **Habit Tracking**: Track your habits and activities privately
- 📊 **Analytics**: View encrypted analytics and insights without exposing your data
- 🌐 **Web3 Integration**: Connect with MetaMask and interact with smart contracts
- 🔐 **Decentralized Storage**: IPFS integration for content storage

## Project Structure

```
.
├── fhevm-hardhat-template/    # Smart contracts and Hardhat configuration
│   ├── contracts/              # Solidity smart contracts
│   ├── deploy/                 # Deployment scripts
│   ├── test/                   # Contract tests
│   └── tasks/                  # Hardhat custom tasks
│
└── luminadiary-frontend/       # Next.js frontend application
    ├── app/                    # Next.js app router pages
    ├── components/             # React components
    ├── hooks/                  # Custom React hooks
    ├── fhevm/                  # FHEVM integration utilities
    └── lib/                    # Utility libraries
```

## Technology Stack

### Smart Contracts
- **Solidity**: Smart contract language
- **FHEVM v0.9.1**: Fully Homomorphic Encryption Virtual Machine
- **Hardhat**: Development environment
- **Ethers.js v6.15.0**: Ethereum library

### Frontend
- **Next.js 15**: React framework
- **TypeScript**: Type-safe JavaScript
- **Tailwind CSS**: Utility-first CSS framework
- **MetaMask**: Wallet integration
- **IPFS (Pinata)**: Decentralized storage

## Getting Started

### Prerequisites

- Node.js >= 20
- npm >= 7.0.0
- MetaMask browser extension
- Hardhat node (for local development)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd zama_luminadiary
   ```

2. **Install contract dependencies**
   ```bash
   cd fhevm-hardhat-template
   npm install
   ```

3. **Install frontend dependencies**
   ```bash
   cd ../luminadiary-frontend
   npm install
   ```

4. **Set up environment variables**

   For contracts (`fhevm-hardhat-template/`):
   ```bash
   npx hardhat vars set MNEMONIC
   npx hardhat vars set INFURA_API_KEY
   ```

   For frontend (`luminadiary-frontend/`):
   - Create `.env.local` if needed for IPFS/Pinata configuration

5. **Compile contracts**
   ```bash
   cd fhevm-hardhat-template
   npm run compile
   ```

6. **Generate ABI files**
   ```bash
   cd ../luminadiary-frontend
   npm run genabi
   ```

### Running Locally

1. **Start Hardhat node** (in one terminal)
   ```bash
   cd fhevm-hardhat-template
   npx hardhat node
   ```

2. **Deploy contracts** (in another terminal)
   ```bash
   cd fhevm-hardhat-template
   npx hardhat deploy --network localhost
   ```

3. **Start frontend in mock mode** (in another terminal)
   ```bash
   cd luminadiary-frontend
   npm run dev:mock
   ```

   Or start in production mode (for Sepolia testnet):
   ```bash
   npm run dev
   ```

4. **Open browser**
   - Navigate to `http://localhost:3000`
   - Connect MetaMask to localhost (Chain ID: 31337)

### Testing

**Contract tests:**
```bash
cd fhevm-hardhat-template
npm test
```

**Frontend build check:**
```bash
cd luminadiary-frontend
npm run check:static
npm run build
```

## Deployment

### Smart Contracts

**Deploy to Sepolia testnet:**
```bash
cd fhevm-hardhat-template
npx hardhat deploy --network sepolia
```

### Frontend

The frontend is configured for deployment on Vercel. See deployment configuration in `luminadiary-frontend/.vercel/`.

**Build for production:**
```bash
cd luminadiary-frontend
npm run build
```

## Contract Addresses

### Sepolia Testnet
- **LuminaDiary**: `0x958b5b422efcB34dC066420BC18588118B1C426c`
- **FHECounter** (example): `0x3a9D08c24e2D076809F057df13A86BAa5e5a2795`

## Development Notes

- The project uses FHEVM v0.9.1 with `ZamaEthereumConfig`
- Frontend supports both mock mode (localhost) and production mode (Sepolia)
- All decryption operations require fresh signatures (no caching)
- WASM files are included in the public directory for FHEVM runtime
- Relayer SDK v0.3.0-5 and Mock Utils v0.3.0-1 are used for FHEVM integration

## License

This project is licensed under the BSD-3-Clause-Clear License.

## Support

For issues and questions:
- Check the [FHEVM Documentation](https://docs.zama.ai/fhevm)
- Visit the [Zama Discord](https://discord.gg/zama)

---

Built with ❤️ using FHEVM technology


