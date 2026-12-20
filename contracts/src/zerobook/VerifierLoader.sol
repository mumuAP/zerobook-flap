// SPDX-License-Identifier: MIT
// Flap integration adapted from flap-sh/FlapPoolLaunchVaultExample, 29334f6.
pragma solidity ^0.8.26;
import {Vm} from "forge-std/Vm.sol";

abstract contract VerifierLoader {
    function deployUnit(bytes memory code) internal returns (address a) {
        assembly ("memory-safe") { a := create(0, add(code, 32), mload(code)) }
        require(a.code.length > 0 && a.code.length < 24576);
    }

    function verifier(string memory name) internal returns (address) {
        Vm cheat = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
        string memory json = cheat.readFile(string.concat("proof-out/", name, ".json"));
        bytes memory code = cheat.parseJsonBytes(json, ".code");
        for (uint256 i; i < 2; i++) {
            string memory path = i == 0 ? ".libs[0]" : ".libs[1]";
            bytes20 lib = bytes20(deployUnit(cheat.parseJsonBytes(json, string.concat(path, ".code"))));
            uint256 offset = cheat.parseJsonUint(json, string.concat(path, ".start"));
            for (uint256 j; j < 20; j++) {
                code[offset + j] = lib[j];
            }
        }
        return deployUnit(code);
    }
}
