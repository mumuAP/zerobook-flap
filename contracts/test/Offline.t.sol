// SPDX-License-Identifier: MIT
// Flap integration adapted from flap-sh/FlapPoolLaunchVaultExample, 29334f6.
pragma solidity ^0.8.26;
import {Fixtures, ZeroBookConfig, Z, IZKVerifier} from "./Fixtures.sol";

contract Offline is Fixtures {
    function setUp() public {
        prepare();
    }

    function reject(IZKVerifier v, Proof memory p) internal view {
        try v.verify(p.data, p.pi) returns (bool ok) {
            require(!ok, "tamper accepted");
        } catch {}
    }

    function check(uint256 idx, string memory name, uint256 n) internal {
        IZKVerifier v = IZKVerifier(vs[idx]);
        Proof memory p = get(name);
        assertEq(p.pi.length, n);
        uint256 g = gasleft();
        assertTrue(v.verify(p.data, p.pi));
        emit log_named_uint(name, g - gasleft());
        for (uint256 i; i < n; i++) {
            p.pi[i] ^= bytes32(uint256(1));
            reject(v, p);
            p.pi[i] ^= bytes32(uint256(1));
        }
        p.data[100] ^= bytes1(uint8(1));
        reject(v, p);
    }

    function test_bid() public {
        check(0, ".bids[0]", 11);
    }

    function test_clearing() public {
        check(1, ".clearing", 41);
    }

    function test_claim() public {
        check(2, ".winner", 8);
    }

    function test_dividend() public {
        check(3, ".first", 9);
    }

    function test_order() public {
        bytes32[] memory p = get(".clearing").pi;
        for (uint256 i; i < 32; i++) {
            assertEq(p[i], get(string.concat(".bids[", vm.toString(i), "]")).pi[0]);
        }
        uint256[8] memory x = [uint256(100), 1000, 5, 23, 101, 97, 2300, 100];
        for (uint256 i; i < 8; i++) {
            assertEq(uint256(p[32 + i]), x[i]);
        }
        bytes32[] memory w = get(".winner").pi;
        assertEq(p[40], w[1]);
        assertEq(uint256(w[4]), 0xc0de2001);
        assertEq(uint256(w[5]), 0xc0de4001);
        assertEq(uint256(w[6]), 1e14);
        assertEq(uint256(w[7]), 97);
        assertEq(uint256(get(".first").pi[2]), 1);
        load("B");
        check(2, ".marginal", 8);
    }

    function testFuzz_accounting(uint64 a, uint64 q, uint64 p) public pure {
        uint256 lots = uint256(a) % 100 + 1;
        uint256 price = uint256(p) % 1000 + 1;
        uint256 qty = uint256(q) % (1000 / price + 1);
        (uint256 pool, uint256 burn) = Z.distribution(lots, 5000 ether);
        assertEq(pool * 2 + burn, 1000000 ether);
        assertEq(lots * price * 1e15 * 5000 ether, price * 1e15 * pool);
        assertEq(Z.refund(1000, price, qty, 1e15) + price * qty * 1e15, 1 ether);
    }

    function validate(ZeroBookConfig memory c) external pure {
        Z.validate(c, address(1));
    }

    function test_invalidConfig() public {
        ZeroBookConfig memory c = config(address(1), bytes32(uint256(1)));
        this.validate(c);
        c.tranche = 101;
        vm.expectRevert(Z.InvalidConfig.selector);
        this.validate(c);
        c.tranche = 100;
        c.winnersBps = 4999;
        vm.expectRevert(Z.InvalidConfig.selector);
        this.validate(c);
        c.winnersBps = 9000;
        c.chPkX = 0;
        vm.expectRevert(Z.InvalidConfig.selector);
        this.validate(c);
    }
}
