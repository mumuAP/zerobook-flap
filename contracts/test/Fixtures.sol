// SPDX-License-Identifier: MIT
// Flap integration adapted from flap-sh/FlapPoolLaunchVaultExample, 29334f6.
pragma solidity ^0.8.26;
import {Test} from "forge-std/Test.sol";
import {ZeroBookConfig, ZeroBookTypes as Z} from "src/zerobook/ZeroBookTypes.sol";
import {IZKVerifier} from "src/zerobook/IZKVerifier.sol";
import {VerifierLoader} from "src/zerobook/VerifierLoader.sol";

abstract contract Fixtures is Test, VerifierLoader {
    struct Proof {
        bytes data;
        bytes32[] pi;
    }
    address[4] vs;
    string book;

    function load(string memory name) internal {
        book = vm.readFile(string.concat("test/fixtures/", name, ".json"));
    }

    function get(string memory path) internal view returns (Proof memory p) {
        p.data = vm.parseJsonBytes(book, string.concat(path, ".proof"));
        p.pi = vm.parseJsonBytes32Array(book, string.concat(path, ".pi"));
    }

    function prepare() internal {
        vs = [verifier("Bid"), verifier("Clearing"), verifier("Claim"), verifier("Dividend")];
        load("A");
    }

    function config(address vf, bytes32 salt) internal view returns (ZeroBookConfig memory c) {
        bytes32[] memory a = get(".bids[0]").pi;
        c.name = "ZeroBook Launch";
        c.symbol = "ZBOOK";
        c.meta = "bafkreig4y5nwb4izyilbbmiydumvkld446d4k7j4ohg3x3q2lfel3fo4yq";
        c.salt = salt;
        c.auctionId = uint256(a[9]);
        c.tranche = 100;
        c.lotSize = 5000 ether;
        c.priceTickWei = 1e15;
        c.depositTicks = 1000;
        c.reservePrice = 5;
        c.bidDuration = 1 days;
        c.settleWindow = 1 days;
        c.epochLength = 1 days;
        c.winnersBps = 9000;
        c.chPkX = a[2];
        c.chPkY = a[3];
        c.minRaiseWei = c.auctionId == 103 ? 0.8 ether : 1.25 ether;
        c.vaultFactory = vf;
    }
}
