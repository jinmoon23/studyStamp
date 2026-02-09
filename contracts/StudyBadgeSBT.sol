// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract StudyBadgeSBT is ERC721, Ownable {
    enum BadgeType { HOURS_100, HOURS_500, HOURS_1000 }

    struct Badge {
        BadgeType badgeType;
        uint256 totalHours;
        uint256 mintedAt;
    }

    uint256 private _tokenIdCounter;
    mapping(uint256 => Badge) public badges;
    mapping(address => mapping(BadgeType => bool)) public hasBadge;

    event BadgeMinted(address indexed to, BadgeType badgeType, uint256 tokenId);

    constructor() ERC721("StudyBadge", "SBADGE") Ownable(msg.sender) {}

    function mintBadge(address to, BadgeType badgeType, uint256 totalHours) external onlyOwner {
        require(!hasBadge[to][badgeType], "Already minted");
        uint256 tokenId = _tokenIdCounter++;
        _safeMint(to, tokenId);
        badges[tokenId] = Badge(badgeType, totalHours, block.timestamp);
        hasBadge[to][badgeType] = true;
        emit BadgeMinted(to, badgeType, tokenId);
    }

    function _update(address to, uint256 tokenId, address auth)
        internal override returns (address)
    {
        address from = _ownerOf(tokenId);
        require(from == address(0) || to == address(0), "Soulbound: non-transferable");
        return super._update(to, tokenId, auth);
    }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        Badge memory badge = badges[tokenId];
        string memory badgeName;
        if (badge.badgeType == BadgeType.HOURS_100) badgeName = "100 Hours Scholar";
        else if (badge.badgeType == BadgeType.HOURS_500) badgeName = "500 Hours Master";
        else badgeName = "1000 Hours Legend";
        return string(abi.encodePacked(
            '{"name":"', badgeName, '","description":"StudyProof Soulbound Badge","totalHours":', 
            _toString(badge.totalHours), '}'
        ));
    }

    function _toString(uint256 value) internal pure returns (string memory) {
        if (value == 0) return "0";
        uint256 temp = value;
        uint256 digits;
        while (temp != 0) { digits++; temp /= 10; }
        bytes memory buffer = new bytes(digits);
        while (value != 0) {
            digits -= 1;
            buffer[digits] = bytes1(uint8(48 + uint256(value % 10)));
            value /= 10;
        }
        return string(buffer);
    }
}
