// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

// Draft only. Install and pin OpenZeppelin Contracts v5 and add tests before use.
import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

/**
 * @notice Non-transferable KES achievement badges.
 * @dev Implements the ERC-5192 locked(tokenId) interface.
 *      Minting is restricted to BADGE_MINTER_ROLE. Transfers and burns are disabled.
 *      The backend/authorized issuer determines eligibility from lifetime KES earned.
 */
contract KESSoulboundBadges is ERC721, AccessControl {
    using Strings for uint256;

    bytes32 public constant BADGE_MINTER_ROLE = keccak256("BADGE_MINTER_ROLE");

    string private _baseTokenURI;
    uint256 private _nextTokenId = 1;

    mapping(address => mapping(uint8 => bool)) public badgeClaimed;
    mapping(uint256 => uint8) public badgeTier;

    error Soulbound();
    error AlreadyClaimed();
    error InvalidTier();

    event Locked(uint256 tokenId);
    event BadgeMinted(address indexed recipient, uint8 indexed tier, uint256 indexed tokenId);

    constructor(address admin, string memory baseURI_)
        ERC721("KES Community Achievements", "KESBADGE")
    {
        require(admin != address(0), "admin=0");
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(BADGE_MINTER_ROLE, admin);
        _baseTokenURI = baseURI_;
    }

    /// @notice Mint one achievement badge per tier and wallet. Tier IDs: 1..4.
    function mintBadge(address recipient, uint8 tier)
        external
        onlyRole(BADGE_MINTER_ROLE)
        returns (uint256 tokenId)
    {
        require(recipient != address(0), "recipient=0");
        if (tier < 1 || tier > 4) revert InvalidTier();
        if (badgeClaimed[recipient][tier]) revert AlreadyClaimed();

        badgeClaimed[recipient][tier] = true;
        tokenId = _nextTokenId++;
        badgeTier[tokenId] = tier;
        _safeMint(recipient, tokenId);
        emit Locked(tokenId);
        emit BadgeMinted(recipient, tier, tokenId);
    }

    /// @notice ERC-5192: all minted tokens are permanently locked.
    function locked(uint256 tokenId) external view returns (bool) {
        _requireOwned(tokenId);
        return true;
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721, AccessControl)
        returns (bool)
    {
        // ERC-5192 interfaceId for locked(uint256) is 0xb45a3c0e.
        return interfaceId == 0xb45a3c0e || super.supportsInterface(interfaceId);
    }

    function _baseURI() internal view override returns (string memory) {
        return _baseTokenURI;
    }

    function setBaseURI(string calldata newBaseURI)
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        _baseTokenURI = newBaseURI;
    }

    /// @dev Disallow transfers and burns; minting (from == address(0)) is permitted.
    function _update(address to, uint256 tokenId, address auth)
        internal
        override
        returns (address)
    {
        address from = _ownerOf(tokenId);
        if (from != address(0) && to != address(0)) revert Soulbound();
        if (from != address(0) && to == address(0)) revert Soulbound();
        return super._update(to, tokenId, auth);
    }
}
