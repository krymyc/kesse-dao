// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

// Initial contract draft. Pin and install OpenZeppelin Contracts v5 before compiling.
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Permit} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";
import {ERC20Votes} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Votes.sol";
import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {Nonces} from "@openzeppelin/contracts/utils/Nonces.sol";

/**
 * @notice KES participation token.
 * @dev Mint/burn only: holders cannot transfer KES to other addresses.
 *      Votes are checkpointed through ERC20Votes. Each recipient is self-delegated
 *      on first mint so their KES balance contributes to historical voting weight.
 *      This is a testnet prototype and requires tests/audit before real deployment.
 */
contract KESToken is ERC20, ERC20Permit, ERC20Votes, AccessControl {
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");

    error KESTransfersDisabled();

    constructor(address admin)
        ERC20("KES", "KES")
        ERC20Permit("KES")
    {
        require(admin != address(0), "admin=0");
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(MINTER_ROLE, admin);
    }

    function mint(address to, uint256 amount) external onlyRole(MINTER_ROLE) {
        require(to != address(0), "to=0");
        _mint(to, amount);
        // Ensure newly rewarded accounts have voting power checkpointed.
        if (delegates(to) == address(0)) {
            _delegate(to, to);
        }
    }

    function burn(uint256 amount) external {
        _burn(_msgSender(), amount);
    }

    function _update(address from, address to, uint256 value)
        internal
        override(ERC20, ERC20Votes)
    {
        // Mint and burn are allowed; peer-to-peer transfers are disabled in MVP.
        if (from != address(0) && to != address(0)) revert KESTransfersDisabled();
        super._update(from, to, value);
    }

    function _delegate(address account, address delegatee) internal override {
        require(account == delegatee, "self delegation only");
        super._delegate(account, delegatee);
    }

    function nonces(address owner)
        public
        view
        override(ERC20Permit, Nonces)
        returns (uint256)
    {
        return super.nonces(owner);
    }
}
