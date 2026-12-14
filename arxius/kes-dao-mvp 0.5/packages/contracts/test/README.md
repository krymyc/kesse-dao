# Contract tests to add before deployment

Required test cases:
- Only MINTER_ROLE can mint.
- KES cannot be transferred between users.
- Minting creates voting checkpoints for the recipient.
- A registered member always receives one base vote.
- KES tiers add 0–4 votes, capped at five total.
- Non-members cannot vote.
- A member cannot vote twice on the same proposal.
- Membership changes during a live proposal do not alter snapshot eligibility (requires
  membership checkpointing in the next contract iteration).
- Quorum, proposal threshold, voting delay and voting period behave as configured.
- Admin transfer and role revocation are controlled.
