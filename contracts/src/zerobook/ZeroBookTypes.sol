// SPDX-License-Identifier: MIT
// Flap integration adapted from flap-sh/FlapPoolLaunchVaultExample, 29334f6.
pragma solidity ^0.8.26;
import {IZKVerifier} from "./IZKVerifier.sol";
import {SafeTransferLib} from "solady/utils/SafeTransferLib.sol";

struct ZeroBookConfig {
    string name;
    string symbol;
    string meta;
    bytes32 salt;
    uint256 auctionId;
    uint64 tranche;
    uint256 lotSize;
    uint128 priceTickWei;
    uint64 depositTicks;
    uint64 reservePrice;
    uint32 bidDuration;
    uint32 settleWindow;
    uint32 epochLength;
    uint16 winnersBps;
    bytes32 chPkX;
    bytes32 chPkY;
    uint256 minRaiseWei;
    address vaultFactory;
}

library ZeroBookTypes {
    uint256 internal constant MAX_BIDS = 32;
    uint256 internal constant TOTAL_SUPPLY = 1_000_000 ether;
    uint256 internal constant FIELD =
        21888242871839275222246405745257275088548364400416034343698204186575808495617;
    error InvalidConfig();

    function validate(ZeroBookConfig memory c, address pair) internal pure {
        if (
            bytes(c.name).length == 0 || bytes(c.symbol).length == 0 || bytes(c.meta).length == 0
                || c.salt == 0 || c.auctionId == 0 || c.auctionId >= 2 ** 248 || c.tranche == 0
                || c.lotSize == 0 || c.lotSize > TOTAL_SUPPLY / 2 / c.tranche || c.priceTickWei == 0
                || c.depositTicks == 0 || c.depositTicks > type(uint64).max / 32 || c.reservePrice == 0
                || c.reservePrice > c.depositTicks || c.bidDuration == 0 || c.settleWindow == 0
                || c.epochLength == 0 || c.winnersBps < 5000 || c.winnersBps > 10000 || c.minRaiseWei == 0
                || c.vaultFactory != pair
        ) revert InvalidConfig();
        uint256 x = uint256(c.chPkX);
        uint256 y = uint256(c.chPkY);
        if (
            x >= FIELD || y >= FIELD
                || addmod(mulmod(y, y, FIELD), 17, FIELD) != mulmod(mulmod(x, x, FIELD), x, FIELD)
        ) {
            revert InvalidConfig();
        }
    }

    function distribution(uint256 sold, uint256 lot) internal pure returns (uint256 pool, uint256 burn) {
        pool = sold * lot;
        burn = TOTAL_SUPPLY - 2 * pool;
    }

    function refund(uint256 deposit, uint256 price, uint256 alloc, uint256 tick)
        internal
        pure
        returns (uint256)
    {
        return (deposit - price * alloc) * tick;
    }
}

abstract contract Payments {
    mapping(bytes32 => bool) public nullifierUsed;
    error AlreadyUsed();
    error InvalidProof();
    error InvalidPayment();
    event Paid(bytes32 indexed id, address indexed recipient, uint256 amount, uint256 fee);

    function _verify(address verifier, bytes calldata proof, bytes32[] memory pi) internal view {
        if (!IZKVerifier(verifier).verify(proof, pi)) revert InvalidProof();
    }

    function _redeem(
        address verifier,
        bytes calldata proof,
        bytes32[] memory pi,
        bytes32 id,
        address recipient,
        address relayer,
        uint256 fee,
        uint256 amount
    ) internal {
        if (nullifierUsed[id]) revert AlreadyUsed();
        if (recipient == address(0) || fee > amount || (fee != 0 && relayer == address(0))) {
            revert InvalidPayment();
        }
        uint256 i = pi.length - 4;
        pi[i] = bytes32(uint256(uint160(recipient)));
        pi[i + 1] = bytes32(uint256(uint160(relayer)));
        pi[i + 2] = bytes32(fee);
        pi[i + 3] = bytes32(block.chainid);
        _verify(verifier, proof, pi);
        nullifierUsed[id] = true;
        if (amount > fee) SafeTransferLib.safeTransferETH(recipient, amount - fee);
        if (fee != 0) SafeTransferLib.safeTransferETH(relayer, fee);
        emit Paid(id, recipient, amount, fee);
    }
}
