// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint8, euint32, externalEuint8, ebool} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title LuminaDiary - Privacy-Preserving Encrypted Diary Platform
/// @author LuminaDiary Team
/// @notice A diary platform where sensitive data (mood scores, activities) are fully encrypted using FHEVM
contract LuminaDiary is ZamaEthereumConfig {
    // ==================== Structures ====================
    
    struct DiaryEntry {
        uint256 id;
        uint256 timestamp;
        string ipfsHash; // IPFS CID for diary content
        euint8 mood; // Encrypted mood score (0-10)
        euint8[] activities; // Encrypted activity types
    }

    struct MoodRecord {
        uint256 timestamp;
        euint8 mood; // Encrypted mood score (0-10)
    }

    struct HabitRecord {
        uint256 habitId;
        uint256 timestamp;
        euint8 activityType; // Encrypted activity type
    }

    // ==================== State Variables ====================
    
    // User-specific data mappings
    mapping(address => mapping(uint256 => DiaryEntry)) public diaries;
    mapping(address => uint256) public diaryCount;
    
    mapping(address => MoodRecord[]) public moodRecords;
    mapping(address => uint256) public moodRecordCount;
    
    mapping(address => HabitRecord[]) public habitRecords;
    mapping(address => mapping(uint256 => uint256)) public habitRecordCounts; // user => habitId => count
    
    // Aggregated statistics (encrypted)
    mapping(address => euint32) public totalMoodSum; // Sum of all mood scores for average calculation
    mapping(address => euint32) public totalDiaryCount; // Total diary count (for statistics)
    
    // Habit tracking
    mapping(address => mapping(uint256 => uint256)) public habitLastActivityTimestamp; // user => habitId => timestamp

    // ==================== Events ====================
    
    event DiaryCreated(address indexed user, uint256 indexed diaryId, string ipfsHash);
    event MoodRecorded(address indexed user, uint256 indexed recordId, uint256 timestamp);
    event HabitActivityRecorded(address indexed user, uint256 indexed habitId, uint256 timestamp);

    // ==================== Diary Functions ====================
    
    /// @notice Create a new diary entry
    /// @param ipfsHash IPFS CID for diary content (title, content, tags)
    /// @param mood Encrypted mood score (0-10)
    /// @param moodProof Proof for mood encryption
    /// @param activities Array of encrypted activity types
    /// @param activityProofs Array of proofs for activity encryptions
    function createDiary(
        string calldata ipfsHash,
        externalEuint8 mood,
        bytes calldata moodProof,
        externalEuint8[] calldata activities,
        bytes[] calldata activityProofs
    ) external {
        require(bytes(ipfsHash).length > 0, "IPFS hash cannot be empty");
        require(activities.length == activityProofs.length, "Activities and proofs length mismatch");
        
        address user = msg.sender;
        uint256 diaryId = diaryCount[user];
        diaryCount[user]++;
        
        // Convert external encrypted values to internal euint8
        euint8 encryptedMood = FHE.fromExternal(mood, moodProof);
        
        // Convert activities
        euint8[] memory encryptedActivities = new euint8[](activities.length);
        for (uint256 i = 0; i < activities.length; i++) {
            encryptedActivities[i] = FHE.fromExternal(activities[i], activityProofs[i]);
        }
        
        // Create diary entry
        diaries[user][diaryId] = DiaryEntry({
            id: diaryId,
            timestamp: block.timestamp,
            ipfsHash: ipfsHash,
            mood: encryptedMood,
            activities: encryptedActivities
        });
        
        // Update counters and mood sum
        _updateCountersAndMoodSum(user, encryptedMood);
        
        // Allow user to decrypt their own data
        _allowDecryption(user, encryptedMood, encryptedActivities);
        
        emit DiaryCreated(user, diaryId, ipfsHash);
    }
    
    function _updateCountersAndMoodSum(address user, euint8 encryptedMood) private {
        totalDiaryCount[user] = FHE.add(totalDiaryCount[user], FHE.asEuint32(1));
        euint32 moodAs32 = FHE.asEuint32(encryptedMood);
        totalMoodSum[user] = FHE.add(totalMoodSum[user], moodAs32);
        
        // Allow user to decrypt the updated totalMoodSum
        // This is necessary because FHE.add creates a new encrypted value that needs authorization
        FHE.allowThis(totalMoodSum[user]);
        FHE.allow(totalMoodSum[user], user);
    }
    
    function _allowDecryption(address user, euint8 encryptedMood, euint8[] memory encryptedActivities) private {
        FHE.allowThis(encryptedMood);
        FHE.allow(encryptedMood, user);
        
        for (uint256 i = 0; i < encryptedActivities.length; i++) {
            FHE.allowThis(encryptedActivities[i]);
            FHE.allow(encryptedActivities[i], user);
        }
    }
    
    /// @notice Get diary entry by ID
    /// @param diaryId Diary entry ID
    /// @return id Diary ID
    /// @return timestamp Creation timestamp
    /// @return ipfsHash IPFS CID
    /// @return mood Encrypted mood score
    /// @return activitiesCount Number of activities
    function getDiary(uint256 diaryId) external view returns (
        uint256 id,
        uint256 timestamp,
        string memory ipfsHash,
        euint8 mood,
        uint256 activitiesCount
    ) {
        address user = msg.sender;
        DiaryEntry memory entry = diaries[user][diaryId];
        
        require(entry.id == diaryId, "Diary not found");
        
        return (
            entry.id,
            entry.timestamp,
            entry.ipfsHash,
            entry.mood,
            entry.activities.length
        );
    }
    
    /// @notice Get diary activity by index
    /// @param diaryId Diary entry ID
    /// @param activityIndex Activity index
    /// @return activity Encrypted activity type
    function getDiaryActivity(uint256 diaryId, uint256 activityIndex) external view returns (euint8 activity) {
        address user = msg.sender;
        DiaryEntry memory entry = diaries[user][diaryId];
        
        require(entry.id == diaryId, "Diary not found");
        require(activityIndex < entry.activities.length, "Activity index out of bounds");
        
        return entry.activities[activityIndex];
    }

    // ==================== Mood Functions ====================
    
    /// @notice Record a mood score
    /// @param mood Encrypted mood score (0-10)
    /// @param moodProof Proof for mood encryption
    function recordMood(
        externalEuint8 mood,
        bytes calldata moodProof
    ) external {
        address user = msg.sender;
        euint8 encryptedMood = FHE.fromExternal(mood, moodProof);
        
        uint256 recordId = moodRecordCount[user];
        moodRecords[user].push(MoodRecord({
            timestamp: block.timestamp,
            mood: encryptedMood
        }));
        
        moodRecordCount[user]++;
        
        // Update total mood sum (convert euint8 to euint32)
        euint32 moodAs32 = FHE.asEuint32(encryptedMood);
        totalMoodSum[user] = FHE.add(totalMoodSum[user], moodAs32);
        
        // Allow user to decrypt the mood record
        FHE.allowThis(encryptedMood);
        FHE.allow(encryptedMood, user);
        
        // Allow user to decrypt the updated totalMoodSum
        // This is necessary because FHE.add creates a new encrypted value that needs authorization
        FHE.allowThis(totalMoodSum[user]);
        FHE.allow(totalMoodSum[user], user);
        
        emit MoodRecorded(user, recordId, block.timestamp);
    }
    
    /// @notice Get mood record by index
    /// @param index Record index
    /// @return timestamp Record timestamp
    /// @return mood Encrypted mood score
    function getMoodRecord(uint256 index) external view returns (uint256 timestamp, euint8 mood) {
        address user = msg.sender;
        require(index < moodRecords[user].length, "Mood record index out of bounds");
        
        MoodRecord memory record = moodRecords[user][index];
        return (record.timestamp, record.mood);
    }
    
    /// @notice Get total mood sum (encrypted) for average calculation
    /// @return sum Encrypted sum of all mood scores
    /// @dev Note: Division must be done off-chain or using a different approach
    /// as FHEVM may not support division directly
    function getTotalMoodSum() external view returns (euint32 sum) {
        return totalMoodSum[msg.sender];
    }
    
    /// @notice Get mood count
    /// @return count Number of mood records
    function getMoodCount() external view returns (uint256 count) {
        return moodRecordCount[msg.sender];
    }
    
    /// @notice Compare two mood records (encrypted comparison)
    /// @param index1 First mood record index
    /// @param index2 Second mood record index
    /// @return isGreater Encrypted boolean indicating if mood1 > mood2
    function compareMoods(uint256 index1, uint256 index2) external returns (ebool isGreater) {
        address user = msg.sender;
        require(index1 < moodRecords[user].length, "Mood record 1 index out of bounds");
        require(index2 < moodRecords[user].length, "Mood record 2 index out of bounds");
        
        euint8 mood1 = moodRecords[user][index1].mood;
        euint8 mood2 = moodRecords[user][index2].mood;
        
        return FHE.gt(mood1, mood2);
    }

    // ==================== Habit Functions ====================
    
    /// @notice Record a habit activity
    /// @param habitId Habit ID
    /// @param activityType Encrypted activity type
    /// @param activityProof Proof for activity encryption
    function recordHabitActivity(
        uint256 habitId,
        externalEuint8 activityType,
        bytes calldata activityProof
    ) external {
        address user = msg.sender;
        euint8 encryptedActivityType = FHE.fromExternal(activityType, activityProof);
        
        habitRecords[user].push(HabitRecord({
            habitId: habitId,
            timestamp: block.timestamp,
            activityType: encryptedActivityType
        }));
        
        habitRecordCounts[user][habitId]++;
        habitLastActivityTimestamp[user][habitId] = block.timestamp;
        
        // Allow user to decrypt
        FHE.allowThis(encryptedActivityType);
        FHE.allow(encryptedActivityType, user);
        
        emit HabitActivityRecorded(user, habitId, block.timestamp);
    }
    
    /// @notice Get habit record count
    /// @param habitId Habit ID
    /// @return count Number of records for this habit
    function getHabitRecordCount(uint256 habitId) external view returns (uint256 count) {
        return habitRecordCounts[msg.sender][habitId];
    }
    
    /// @notice Get habit activity record by index
    /// @param index Record index
    /// @return habitId Habit ID
    /// @return timestamp Record timestamp
    /// @return activityType Encrypted activity type
    function getHabitRecord(uint256 index) external view returns (
        uint256 habitId,
        uint256 timestamp,
        euint8 activityType
    ) {
        address user = msg.sender;
        require(index < habitRecords[user].length, "Habit record index out of bounds");
        
        HabitRecord memory record = habitRecords[user][index];
        return (record.habitId, record.timestamp, record.activityType);
    }
    
    /// @notice Get last activity timestamp for a habit
    /// @param habitId Habit ID
    /// @return timestamp Last activity timestamp (0 if never recorded)
    function getHabitLastActivityTimestamp(uint256 habitId) external view returns (uint256 timestamp) {
        return habitLastActivityTimestamp[msg.sender][habitId];
    }
    
    /// @notice Get total habit records count
    /// @return count Total number of habit records
    function getTotalHabitRecordCount() external view returns (uint256 count) {
        return habitRecords[msg.sender].length;
    }

    // ==================== Statistics Functions ====================
    
    /// @notice Get total diary count (encrypted)
    /// @return count Encrypted diary count
    function getTotalDiaryCount() external view returns (euint32 count) {
        return totalDiaryCount[msg.sender];
    }
    
    /// @notice Get diary count (cleartext)
    /// @return count Number of diaries
    function getDiaryCount() external view returns (uint256 count) {
        return diaryCount[msg.sender];
    }
}

