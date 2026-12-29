// SPDX-License-Identifier: MIT
// Flap integration adapted from flap-sh/FlapPoolLaunchVaultExample, 29334f6.
pragma solidity ^0.8.26;
import {Script} from "forge-std/Script.sol";
import {VerifierLoader} from "src/zerobook/VerifierLoader.sol";
import {ZeroBookLauncherFactory} from "src/zerobook/ZeroBookLauncherFactory.sol";
import {ZeroBookVaultFactory} from "src/zerobook/ZeroBookVaultFactory.sol";
import {LaunchVaultAddresses} from "src/flap/LaunchVaultAddresses.sol";

// Optional testnet script. No signer material. Never called by the demo or CI.
contract DeployTestnet is Script, VerifierLoader {
    event TestnetPair(address indexed launcherFactory, address indexed vaultFactory, address[4] verifiers);

    function run() external {
        require(block.chainid == 97, "testnet only");
        address sender = vm.envAddress("TESTNET_SENDER");
        require(sender != address(0) && sender.code.length == 0, "expected EOA");
        require(LaunchVaultAddresses.hub().code.length != 0, "missing Portal");
        vm.startBroadcast(sender);
        address[4] memory vs;
        vs[0] = verifier("Bid");
        vs[1] = verifier("Clearing");
        vs[2] = verifier("Claim");
        vs[3] = verifier("Dividend");
        address predicted = vm.computeCreateAddress(sender, vm.getNonce(sender) + 1);
        ZeroBookVaultFactory vf = new ZeroBookVaultFactory(predicted);
        ZeroBookLauncherFactory lf = new ZeroBookLauncherFactory(
            LaunchVaultAddresses.hub(), LaunchVaultAddresses.guardian(), address(vf), vs
        );
        require(address(lf) == predicted);
        vm.stopBroadcast();
        require(
            lf.pairedVaultFactory() == address(vf) && vf.launcherFactory() == address(lf), "pair mismatch"
        );
        require(keccak256(bytes(lf.factorySpecVersion())) == keccak256("lf-v1"), "launcher spec");
        require(keccak256(bytes(vf.factorySpecVersion())) == keccak256("pl-v1"), "vault spec");
        for (uint256 i; i < 4; i++) {
            require(
                lf.verifiers(i) == vs[i] && vs[i].code.length > 0 && vs[i].code.length < 24576,
                "verifier mismatch"
            );
        }
        emit TestnetPair(address(lf), address(vf), vs);
    }
}
