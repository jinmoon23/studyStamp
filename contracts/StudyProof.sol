// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract StudyProof {
    event StudySessionRecorded(
        address indexed user,
        bytes32 sessionHash,
        uint256 duration,
        uint256 timestamp
    );

    mapping(address => bytes32[]) public userSessions;
    mapping(address => uint256) public totalStudyTime;

    function recordSession(bytes32 _sessionHash, uint256 _duration) external {
        userSessions[msg.sender].push(_sessionHash);
        totalStudyTime[msg.sender] += _duration;
        emit StudySessionRecorded(msg.sender, _sessionHash, _duration, block.timestamp);
    }

    function getSessionCount(address _user) external view returns (uint256) {
        return userSessions[_user].length;
    }

    function getUserSessions(address _user) external view returns (bytes32[] memory) {
        return userSessions[_user];
    }
}
