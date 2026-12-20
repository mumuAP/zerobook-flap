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
    function run() external {
        require(block.chainid == 97, "testnet only");
        address sender = vm.envAddress("TESTNET_SENDER");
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
    }
}
