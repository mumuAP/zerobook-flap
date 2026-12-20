// SPDX-License-Identifier: MIT
// Flap integration adapted from flap-sh/FlapPoolLaunchVaultExample, 29334f6.
pragma solidity ^0.8.26;
import {LauncherFactoryBase} from "src/flap/LauncherFactoryBase.sol";
import {LauncherDataSchema, FieldDescriptor} from "src/flap/IVaultSchemas.sol";
import {LibClone} from "solady/utils/LibClone.sol";
import {UpgradeableBeacon} from "solady/utils/UpgradeableBeacon.sol";
import {ZeroBookLauncher} from "./ZeroBookLauncher.sol";
import {ZeroBookConfig, ZeroBookTypes as Z} from "./ZeroBookTypes.sol";

contract ZeroBookLauncherFactory is LauncherFactoryBase {
    address public immutable hub;
    address public immutable guardian;
    address public immutable pairedVaultFactory;
    address public immutable beacon;
    address[4] public verifiers;
    mapping(uint256 => bool) public used;
    error InvalidData();
    event Created(address indexed launcher, address indexed creator, uint256 indexed id);

    constructor(address h, address g, address pair, address[4] memory vs) {
        if (h == address(0) || g == address(0) || pair == address(0)) revert InvalidData();
        for (uint256 i; i < 4; i++) {
            if (vs[i].code.length == 0) revert InvalidData();
        }
        hub = h;
        guardian = g;
        pairedVaultFactory = pair;
        verifiers = vs;
        beacon = address(new UpgradeableBeacon(address(this), address(new ZeroBookLauncher())));
    }

    function _getHub() internal view override returns (address) {
        return hub;
    }

    function _getGuardian() internal view override returns (address) {
        return guardian;
    }

    function _newLauncher(address owner, bytes calldata data) internal override returns (address launcher) {
        ZeroBookConfig memory c = abi.decode(data, (ZeroBookConfig));
        if (keccak256(abi.encode(c)) != keccak256(data) || used[c.auctionId]) revert InvalidData();
        Z.validate(c, pairedVaultFactory);
        used[c.auctionId] = true;
        launcher = LibClone.deployDeterministicERC1967BeaconProxy(beacon, c.salt);
        ZeroBookLauncher(launcher).initialize{value: msg.value}(hub, owner, c, verifiers);
        emit Created(launcher, owner, c.auctionId);
    }

    // Frozen beacon: the guardian can enable refunds but cannot replace payout logic.
    function upgradeVaultImplementation(address) external override onlyGuardian {
        revert InvalidData();
    }

    function launcherDataSchema() external pure override returns (LauncherDataSchema memory s) {
        s.description = "Sealed auction. Use an unused ID, a mined salt and a validated Grumpkin key.";
        s.fields = new FieldDescriptor[](18);
        s.fields[0] = FieldDescriptor("name", "string", "name", 0);
        s.fields[1] = FieldDescriptor("symbol", "string", "symbol", 0);
        s.fields[2] = FieldDescriptor("meta", "string", "meta", 0);
        s.fields[3] = FieldDescriptor("salt", "bytes32", "salt", 0);
        s.fields[4] = FieldDescriptor("auctionId", "uint256", "auction id", 0);
        s.fields[5] = FieldDescriptor("tranche", "uint64", "tranche", 0);
        s.fields[6] = FieldDescriptor("lotSize", "uint256", "lot size", 0);
        s.fields[7] = FieldDescriptor("priceTickWei", "uint128", "price tick wei", 0);
        s.fields[8] = FieldDescriptor("depositTicks", "uint64", "deposit ticks", 0);
        s.fields[9] = FieldDescriptor("reservePrice", "uint64", "reserve price", 0);
        s.fields[10] = FieldDescriptor("bidDuration", "uint32", "bid duration", 0);
        s.fields[11] = FieldDescriptor("settleWindow", "uint32", "settle window", 0);
        s.fields[12] = FieldDescriptor("epochLength", "uint32", "epoch length", 0);
        s.fields[13] = FieldDescriptor("winnersBps", "uint16", "winners bps", 0);
        s.fields[14] = FieldDescriptor("chPkX", "bytes32", "ch pk x", 0);
        s.fields[15] = FieldDescriptor("chPkY", "bytes32", "ch pk y", 0);
        s.fields[16] = FieldDescriptor("minRaiseWei", "uint256", "min raise wei", 0);
        s.fields[17] = FieldDescriptor("vaultFactory", "address", "vault factory", 0);
    }
}
