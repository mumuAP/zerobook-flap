// SPDX-License-Identifier: MIT
// Flap integration adapted from flap-sh/FlapPoolLaunchVaultExample, 29334f6.
pragma solidity ^0.8.26;
import {IPortal, IPortalTypes} from "src/flap/IPortal.sol";
import {LibClone} from "solady/utils/LibClone.sol";
import {UpgradeableBeacon} from "solady/utils/UpgradeableBeacon.sol";
import {DirectLaunchVaultFactoryBase} from "src/flap/DirectLaunchVaultFactoryBase.sol";
import {Distribution} from "src/flap/Distribution.sol";
import {VaultDataSchema, FieldDescriptor, FactoryPolicy} from "src/flap/IVaultSchemas.sol";
import {ZeroBookVault} from "./ZeroBookVault.sol";
import {ZeroBookLauncher} from "./ZeroBookLauncher.sol";

contract ZeroBookVaultFactory is DirectLaunchVaultFactoryBase {
    mapping(address => address) public vaultOf;
    address public immutable beacon;
    address public immutable launcherFactory;
    uint16 public constant VAULT_SLOT_BPS = 8000;
    error NotFromLauncherFactory(address launcher);
    error VaultDataLauncherMismatch(address expected, address got);
    error VaultSlotBpsMismatch(uint16 got, uint16 expected);
    error NativeQuoteOnly(address quoteToken);
    error LauncherNotLaunching(address launcher);
    error LauncherNotFunded(uint256 raised, uint256 target);
    error InvalidContributorBps(uint256 bps);
    event FlapVaultImplementationUpgraded(address implementation);
    event ZeroBookVaultCreated(address indexed vault, address indexed token, address indexed launcher);

    constructor(address launcherFactory_) {
        if (launcherFactory_ == address(0)) revert ZeroAddress();
        launcherFactory = launcherFactory_;
        beacon = address(new UpgradeableBeacon(address(this), address(new ZeroBookVault())));
    }

    function newVault(address token, address creator, uint8 launchKind, bytes calldata launchParams)
        external
        override
        onlyHub
        returns (address vault)
    {
        (IPortalTypes.CreateTaxTokenParams memory p, Distribution memory d, bytes memory vaultData) =
            _validateLaunch(token, creator, launchKind, launchParams);
        _requireNoReserveDistribution(d);
        if (IPortal(_getHub()).getLauncher(creator).launcherFactory != launcherFactory) {
            revert NotFromLauncherFactory(creator);
        }
        if (vaultData.length != 64) revert InvalidVaultData();
        (address named, uint256 bps) = abi.decode(vaultData, (address, uint256));
        if (named != creator) revert VaultDataLauncherMismatch(creator, named);
        if (bps < 5000 || bps > 10000) revert InvalidContributorBps(bps);
        if (p.quoteToken != address(0)) revert NativeQuoteOnly(p.quoteToken);
        uint16 slotBps = _vaultSlotBps(p.feeConfigs);
        if (slotBps != VAULT_SLOT_BPS) revert VaultSlotBpsMismatch(slotBps, VAULT_SLOT_BPS);
        ZeroBookLauncher l = ZeroBookLauncher(creator);
        if (!l.launching()) revert LauncherNotLaunching(creator);
        if (l.config().winnersBps != bps) revert InvalidContributorBps(bps);
        vault = LibClone.deployDeterministicERC1967BeaconProxy(beacon, bytes32(uint256(uint160(token))));
        ZeroBookVault(payable(vault)).initialize(token, creator, uint16(bps));
        vaultOf[token] = vault;
        emit ZeroBookVaultCreated(vault, token, creator);
    }

    function _vaultSlotBps(IPortalTypes.FeeConfig[] memory fees) internal view returns (uint16) {
        for (uint256 i; i < fees.length; ++i) {
            if (fees[i].feeType != IPortalTypes.FeeSlotType.VAULT) continue;
            IPortalTypes.FeeConfigVault memory v =
                abi.decode(fees[i].configData, (IPortalTypes.FeeConfigVault));
            if (v.vaultFactory == address(this)) return fees[i].bps;
        }
        return 0;
    }

    function vaultDataSchema() public pure override returns (VaultDataSchema memory schema) {
        schema.description =
            "ZeroBook vault: shares native BNB tax revenue between the winners of the launching ZeroBookLauncher (pro rata) and its creator. Set by the launcher, not by hand.";
        schema.fields = new FieldDescriptor[](2);
        schema.fields[0] = FieldDescriptor("launcher", "address", "The ZeroBookLauncher that is launching", 0);
        schema.fields[1] = FieldDescriptor("winnersBps", "uint16", "Winners' share in bps (5000-10000)", 0);
    }

    function isQuoteTokenSupported(address quoteToken) public pure override returns (bool) {
        return quoteToken == address(0);
    }

    function factorySpecVersion() public pure override returns (string memory) {
        return "pl-v1";
    }

    function tokenCreationPolicies() public pure override returns (FactoryPolicy[] memory policies) {
        policies = new FactoryPolicy[](2);
        policies[0] = FactoryPolicy({
            target: "quoteToken",
            operator: "eq",
            value: abi.encode(address(0)),
            description: "Native BNB quote only."
        });
        policies[1] = FactoryPolicy({
            target: "vaultSlotBps",
            operator: "eq",
            value: abi.encode(uint256(VAULT_SLOT_BPS)),
            description: "The VAULT slot must take exactly 80% of the tax."
        });
    }

    function upgradeVaultImplementation(address) external override onlyGuardian {
        revert InvalidVaultData();
    }

    function beaconImplementation() external view returns (address) {
        return UpgradeableBeacon(beacon).implementation();
    }
}

