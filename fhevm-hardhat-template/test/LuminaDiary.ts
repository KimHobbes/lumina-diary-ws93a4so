import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { ethers, fhevm } from "hardhat";
import { LuminaDiary, LuminaDiary__factory } from "../types";
import { expect } from "chai";
import { FhevmType } from "@fhevm/hardhat-plugin";

type Signers = {
  deployer: HardhatEthersSigner;
  alice: HardhatEthersSigner;
  bob: HardhatEthersSigner;
};

async function deployFixture() {
  const factory = (await ethers.getContractFactory("LuminaDiary")) as LuminaDiary__factory;
  const luminaDiaryContract = (await factory.deploy()) as LuminaDiary;
  const luminaDiaryContractAddress = await luminaDiaryContract.getAddress();

  return { luminaDiaryContract, luminaDiaryContractAddress };
}

describe("LuminaDiary", function () {
  let signers: Signers;
  let luminaDiaryContract: LuminaDiary;
  let luminaDiaryContractAddress: string;

  before(async function () {
    const ethSigners: HardhatEthersSigner[] = await ethers.getSigners();
    signers = { deployer: ethSigners[0], alice: ethSigners[1], bob: ethSigners[2] };
  });

  beforeEach(async function () {
    // Check whether the tests are running against an FHEVM mock environment
    if (!fhevm.isMock) {
      console.warn(`This hardhat test suite cannot run on Sepolia Testnet`);
      this.skip();
    }

    ({ luminaDiaryContract, luminaDiaryContractAddress } = await deployFixture());
  });

  it("should create a diary entry", async function () {
    const ipfsHash = "QmTest123";
    const moodScore = 8;
    const activityType = 1;

    // Encrypt mood and activity
    const encryptedMood = await fhevm
      .createEncryptedInput(luminaDiaryContractAddress, signers.alice.address)
      .add8(moodScore)
      .encrypt();

    const encryptedActivity = await fhevm
      .createEncryptedInput(luminaDiaryContractAddress, signers.alice.address)
      .add8(activityType)
      .encrypt();

    // Create diary
    const tx = await luminaDiaryContract
      .connect(signers.alice)
      .createDiary(
        ipfsHash,
        encryptedMood.handles[0],
        encryptedMood.inputProof,
        [encryptedActivity.handles[0]],
        [encryptedActivity.inputProof]
      );
    await tx.wait();

    // Verify diary was created
    const diaryCount = await luminaDiaryContract.connect(signers.alice).getDiaryCount();
    expect(diaryCount).to.eq(1);

    // Get diary
    const diary = await luminaDiaryContract.connect(signers.alice).getDiary(0);
    expect(diary.id).to.eq(0);
    expect(diary.ipfsHash).to.eq(ipfsHash);
  });

  it("should record a mood", async function () {
    const moodScore = 7;

    // Encrypt mood
    const encryptedMood = await fhevm
      .createEncryptedInput(luminaDiaryContractAddress, signers.alice.address)
      .add8(moodScore)
      .encrypt();

    // Record mood
    const tx = await luminaDiaryContract
      .connect(signers.alice)
      .recordMood(encryptedMood.handles[0], encryptedMood.inputProof);
    await tx.wait();

    // Verify mood was recorded
    const moodCount = await luminaDiaryContract.connect(signers.alice).getMoodCount();
    expect(moodCount).to.eq(1);

    // Get mood record
    const moodRecord = await luminaDiaryContract.connect(signers.alice).getMoodRecord(0);
    expect(moodRecord.timestamp).to.be.gt(0);

    // Decrypt mood
    const decryptedMood = await fhevm.userDecryptEuint(
      FhevmType.euint8,
      moodRecord.mood,
      luminaDiaryContractAddress,
      signers.alice,
    );
    expect(decryptedMood).to.eq(moodScore);
  });

  it("should record a habit activity", async function () {
    const habitId = 1;
    const activityType = 2;

    // Encrypt activity
    const encryptedActivity = await fhevm
      .createEncryptedInput(luminaDiaryContractAddress, signers.alice.address)
      .add8(activityType)
      .encrypt();

    // Record habit activity
    const tx = await luminaDiaryContract
      .connect(signers.alice)
      .recordHabitActivity(habitId, encryptedActivity.handles[0], encryptedActivity.inputProof);
    await tx.wait();

    // Verify habit was recorded
    const habitCount = await luminaDiaryContract.connect(signers.alice).getHabitRecordCount(habitId);
    expect(habitCount).to.eq(1);
  });
});

