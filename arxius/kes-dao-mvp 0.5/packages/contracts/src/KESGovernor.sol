// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Governor} from "@openzeppelin/contracts/governance/Governor.sol";
import {GovernorSettings} from "@openzeppelin/contracts/governance/extensions/GovernorSettings.sol";
import {GovernorCountingSimple} from "@openzeppelin/contracts/governance/extensions/GovernorCountingSimple.sol";
import {GovernorVotes} from "@openzeppelin/contracts/governance/extensions/GovernorVotes.sol";
import {GovernorVotesQuorumFraction} from "@openzeppelin/contracts/governance/extensions/GovernorVotesQuorumFraction.sol";
import {IVotes} from "@openzeppelin/contracts/governance/utils/IVotes.sol";

/**
 * @notice One verified member gets one base vote, with up to four additional
 *         votes based on their KES balance at the proposal snapshot.
 * @dev Membership is allowlisted by administrators. The production version should
 *      snapshot membership as well, and should include timelock + proposal controls.
 */
contract KESGovernor is
    Governor,
    GovernorSettings,
    GovernorCountingSimple,
    GovernorVotes,
    GovernorVotesQuorumFraction
{
    address public admin;
    mapping(address => bool) public isMember;

    event MemberStatusChanged(address indexed account, bool active);

    modifier onlyAdmin() {
        require(msg.sender == admin, "not admin");
        _;
    }

    constructor(
        IVotes token,
        address initialAdmin,
        uint48 votingDelayBlocks,
        uint32 votingPeriodBlocks,
        uint256 proposalThresholdVotes,
        uint256 quorumPercent
    )
        Governor("KES DAO")
        GovernorSettings(votingDelayBlocks, votingPeriodBlocks, proposalThresholdVotes)
        GovernorVotes(token)
        GovernorVotesQuorumFraction(quorumPercent)
    {
        require(initialAdmin != address(0), "admin=0");
        admin = initialAdmin;
    }

    function setMember(address account, bool active) external onlyAdmin {
        require(account != address(0), "account=0");
        isMember[account] = active;
        emit MemberStatusChanged(account, active);
    }

    function setAdmin(address newAdmin) external onlyAdmin {
        require(newAdmin != address(0), "admin=0");
        admin = newAdmin;
    }

    function _getVotes(address account, uint256 timepoint, bytes memory params)
        internal
        view
        override(Governor, GovernorVotes)
        returns (uint256)
    {
        if (!isMember[account]) return 0;

        uint256 balance = token().getPastVotes(account, timepoint);
        // One vote for every registered member, plus participation tiers.
        // KES uses 18 decimals. Maximum total weight = 5.
        uint256 bonus;
        if (balance >= 1_000 ether) bonus = 4;
        else if (balance >= 600 ether) bonus = 3;
        else if (balance >= 300 ether) bonus = 2;
        else if (balance >= 100 ether) bonus = 1;

        return 1 + bonus;
    }

    function _countVote(
        uint256 proposalId,
        address account,
        uint8 support,
        uint256 totalWeight,
        bytes memory params
    ) internal override(Governor, GovernorCountingSimple) {
        super._countVote(proposalId, account, support, totalWeight, params);
    }
}
