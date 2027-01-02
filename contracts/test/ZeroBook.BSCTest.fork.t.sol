// SPDX-License-Identifier: MIT
// Flap integration adapted from flap-sh/FlapPoolLaunchVaultExample, 29334f6.
pragma solidity ^0.8.26;
import {Fixtures, ZeroBookConfig} from "./Fixtures.sol";
import {ZeroBookLauncher} from "src/zerobook/ZeroBookLauncher.sol";
import {ZeroBookLauncherFactory} from "src/zerobook/ZeroBookLauncherFactory.sol";
import {ZeroBookVaultFactory} from "src/zerobook/ZeroBookVaultFactory.sol";
import {ZeroBookVault} from "src/zerobook/ZeroBookVault.sol";
import {IPortal, IPortalTypes} from "src/flap/IPortal.sol";
import {Distribution, DistributionTarget} from "src/flap/Distribution.sol";
import {ClonesUpgradeable} from "@openzeppelin-contracts-upgradeable/proxy/ClonesUpgradeable.sol";
import {IERC20} from "@openzeppelin/token/ERC20/IERC20.sol";
import {LaunchVaultAddresses} from "src/flap/LaunchVaultAddresses.sol";

interface FactoryViews {
    function vaultFactoryMultiplier(address factory) external view returns (bool, uint16);
    function launchQuoteConfig(uint8 kind, address quote) external view returns (bool, uint256);
}

interface Pair {
    function token0() external view returns (address);
    function getReserves() external view returns (uint112, uint112, uint32);
}

interface IVersioned {
    function version() external view returns (string memory);
}

interface IRouterLike {
    function swapExactETHForTokensSupportingFeeOnTransferTokens(
        uint256 amountOutMin,
        address[] calldata path,
        address to,
        uint256 deadline
    ) external payable;
    function swapExactTokensForETHSupportingFeeOnTransferTokens(
        uint256 amountIn,
        uint256 amountOutMin,
        address[] calldata path,
        address to,
        uint256 deadline
    ) external;
}

interface ITaxTokenLike {
    function taxProcessor() external view returns (address);
}

interface ITaxProcessorLike {
    function dispatch() external;
    function feeQuoteBalance() external view returns (uint256);
    function marketQuoteBalance() external view returns (uint256);
    function pendingDividendQuoteTokenBalance() external view returns (uint256);
    function lpQuoteBalance() external view returns (uint256);
}

contract ZeroBookFork is Fixtures {
    address constant portalAddr = 0x000042108465206185A077Edc3F3fd2b49060000;
    IPortal constant portal = IPortal(portalAddr);
    address constant tokenImpl = 0x7777c57ff7dc441c1715b2e36fa581c48B782222;
    address constant wbnb = 0xae13d989daC2f0dEbFf460aC112a837C89BAa7cd;
    address constant v2Router = 0xc9D63ddCB9549578057EAB6A83a543DdFEE2b8c3;
    address creator = address(uint160(0xc0de0001));
    address trader = address(uint160(0xc0de0004));
    uint256 saltCounter;
    ZeroBookLauncher l;
    ZeroBookVault v;
    ZeroBookVaultFactory vf;
    ZeroBookLauncherFactory lf;

    function setUp() public {
        string memory url = vm.envOr("BSC_TESTNET_RPC_URL", string(""));
        if (bytes(url).length == 0) {
            emit log("SKIP: BSC_TESTNET_RPC_URL missing");
            vm.skip(true);
            return;
        }
        vm.createSelectFork(url);
        assertEq(block.chainid, 97);
        assertEq(portalAddr, LaunchVaultAddresses.hub());
        emit log_named_string("Portal", IVersioned(portalAddr).version());
        emit log_named_uint("block", block.number);
        emit log_named_uint("flags", portal.featureFlags());
        assertEq(portal.SALT_LOCK_FEE(), 0.005 ether);
        vm.deal(creator, 20 ether);
        vm.deal(trader, 1000 ether);
        prepare();
        address next = vm.computeCreateAddress(address(this), vm.getNonce(address(this)) + 1);
        vf = new ZeroBookVaultFactory(next);
        lf = new ZeroBookLauncherFactory(portalAddr, LaunchVaultAddresses.guardian(), address(vf), vs);
        assertEq(next, address(lf));
    }

    function _mineSalt(bytes32 seed) internal returns (bytes32 salt) {
        uint256 start = ++saltCounter << 128;
        for (uint256 i = start;; ++i) {
            assembly ("memory-safe") {
                mstore(0x00, seed)
                mstore(0x20, i)
                salt := keccak256(0x00, 0x40)
            }
            if (
                uint16(uint160(ClonesUpgradeable.predictDeterministicAddress(tokenImpl, salt, portalAddr)))
                    == 0x7777
            ) {
                return salt;
            }
        }
    }

    function _buy(address token, uint256 bnb) internal {
        address[] memory path = new address[](2);
        path[0] = wbnb;
        path[1] = token;
        IRouterLike(v2Router).swapExactETHForTokensSupportingFeeOnTransferTokens{value: bnb}(
            0, path, trader, block.timestamp + 600
        );
    }

    function _sell(address token, uint256 amount) internal {
        IERC20(token).approve(v2Router, amount);
        address[] memory path = new address[](2);
        path[0] = token;
        path[1] = wbnb;
        IRouterLike(v2Router)
            .swapExactTokensForETHSupportingFeeOnTransferTokens(
                amount, 0, path, trader, block.timestamp + 600
            );
    }

    function _taxLiquidated(address proc) internal view returns (bool) {
        ITaxProcessorLike t = ITaxProcessorLike(proc);
        return t.feeQuoteBalance() > 0 || t.marketQuoteBalance() > 0
            || t.pendingDividendQuoteTokenBalance() > 0 || t.lpQuoteBalance() > 0;
    }

    function _generateTaxAndDispatch(address token) internal {
        vm.warp(block.timestamp + 601); // past the anti-farmer / sniper window
        address proc = ITaxTokenLike(token).taxProcessor();
        vm.startPrank(trader);
        _buy(token, 40 ether);
        for (uint256 i; i < 80; ++i) {
            if (i >= 2 && _taxLiquidated(proc) && ITaxProcessorLike(proc).marketQuoteBalance() > 0) break;
            uint256 sellAmt = IERC20(token).balanceOf(trader) * 30 / 100;
            if (sellAmt == 0) break;
            uint256 before_ = trader.balance;
            _sell(token, sellAmt);
            uint256 proceeds = trader.balance - before_;
            if (proceeds > 0) _buy(token, proceeds * 90 / 100);
        }
        vm.stopPrank();
        assertTrue(_taxLiquidated(proc), "tax never liquidated within the round budget");
        ITaxProcessorLike(proc).dispatch();
    }

    function create() internal {
        createFor(1 days);
    }

    function createFor(uint32 bidDuration) internal {
        ZeroBookConfig memory c = config(address(vf), _mineSalt("ZeroBook"));
        c.bidDuration = bidDuration;
        uint256 beforeBal = creator.balance;
        vm.prank(creator);
        l = ZeroBookLauncher(portal.newLauncher{value: 0.005 ether}(address(lf), abi.encode(c)));
        assertEq(beforeBal - creator.balance, 0.005 ether);
        assertEq(portal.getLauncher(address(l)).launcherFactory, address(lf));
    }

    function bidder(uint256 i) internal pure returns (address) {
        return address(uint160(0xc0de1000 + i));
    }

    function sendBid(Proof memory p, uint256 amount) internal {
        l.bid{value: amount}(p.pi[0], [p.pi[6], p.pi[7], p.pi[8]], p.pi[4], p.pi[5], p.data);
    }

    function fill() internal {
        fillN(32);
    }

    function fillN(uint256 n) internal {
        // Parse the same proofs in bounded buffers instead of copying the entire book per bid.
        string memory prefix = string.concat("proof-out/book-", vm.toString(l.config().auctionId), "-");
        for (uint256 i; i < n; i++) {
            string memory row = vm.readFile(string.concat(prefix, vm.toString(i), ".json"));
            Proof memory p = Proof(vm.parseJsonBytes(row, ".proof"), vm.parseJsonBytes32Array(row, ".pi"));
            address who = bidder(i);
            vm.deal(who, 1 ether);
            vm.prank(who);
            uint256 g = gasleft();
            sendBid(p, 1 ether);
            if (i == 0) emit log_named_uint("bid gas", g - gasleft());
            assertEq(who.balance, 0);
            assertEq(l.commits(i), p.pi[0]);
            assertEq(l.depositor(i), who);
        }
        assertEq(l.count(), n);
        assertEq(address(l).balance, n * 1 ether);
    }

    function ready() internal {
        create();
        fill();
        vm.warp(l.bidEnd());
    }

    function commitDummyPackages(bytes32 allocRoot) internal {
        uint256 n = l.count();
        bytes32[32] memory hashes;
        for (uint256 i; i < n; i++) {
            bytes memory ct = abi.encodePacked("zerobook-local-package", i, l.commits(i), allocRoot);
            vm.prank(creator);
            l.publishClaimPackage(i, ct);
            hashes[i] = sha256(ct);
        }
        bytes32 root = sha256(abi.encodePacked(hashes));
        vm.prank(creator);
        l.finalizeClaimPackages(root, allocRoot, hashes);
        vm.warp(block.timestamp + l.PACKAGE_CHECK_DELAY());
    }

    function prepareSettle(Proof memory p) internal {
        if (l.packageRoot() == bytes32(0)) commitDummyPackages(p.pi[40]);
    }

    function settle(Proof memory p) internal {
        prepareSettle(p);
        uint256 g = gasleft();
        l.settle(
            p.data, uint64(uint256(p.pi[35])), uint64(uint256(p.pi[38])), uint64(uint256(p.pi[39])), p.pi[40]
        );
        emit log_named_uint("settle gas", g - gasleft());
    }

    function settleRaw(Proof memory p) internal {
        l.settle(
            p.data, uint64(uint256(p.pi[35])), uint64(uint256(p.pi[38])), uint64(uint256(p.pi[39])), p.pi[40]
        );
    }

    function launch() internal {
        ready();
        settle(get(".clearing"));
        v = ZeroBookVault(payable(vf.vaultOf(l.token())));
    }

    function addr(bytes32 a) internal pure returns (address) {
        return address(uint160(uint256(a)));
    }

    function claim(Proof memory p) internal {
        bytes32[] memory a = p.pi;
        uint256 g = gasleft();
        l.claim(p.data, a[2], uint64(uint256(a[0])), addr(a[4]), addr(a[5]), uint256(a[6]));
        emit log_named_uint("claim gas", g - gasleft());
    }

    function dividend(Proof memory p) internal {
        bytes32[] memory a = p.pi;
        uint256 g = gasleft();
        v.claimDividend(
            p.data, uint256(a[2]), a[3], uint64(uint256(a[0])), addr(a[5]), addr(a[6]), uint256(a[7])
        );
        emit log_named_uint("dividend gas", g - gasleft());
    }

    function epoch(uint256 e) internal {
        uint256 beforeBal = address(v).balance;
        _generateTaxAndDispatch(l.token());
        uint256 tax = address(v).balance - beforeBal;
        assertGt(tax, 0);
        emit log_named_uint("tax wei", tax);
        vm.warp(block.timestamp + 1 days);
        v.closeEpoch();
        assertEq(v.epochPot(e), tax * 9000 / 10000);
        emit log_named_uint("pot wei", v.epochPot(e));
    }

    function discountOnLocalFork() internal {
        address admin = ProxyOwner(0x0000Ed588dfc01749C20bA69b5f8c77d706E0000).owner();
        vm.prank(admin);
        portal.setLauncherFactoryMultiplier(address(lf), 5000, true);
        emit log("LOCAL ONLY: 50% factory floor");
    }

    function test_01_fullJourney() public {
        discountOnLocalFork();
        journey(true);
    }

    // A config lookup alone does not prove access. Check BOTH flags before the actual Portal journey.
    function assertNotEnabled() internal {
        (bool le, uint16 lm) = portal.launcherFactoryMultiplier(address(lf));
        (bool ve, uint16 vmul) = FactoryViews(portalAddr).vaultFactoryMultiplier(address(vf));
        assertFalse(le);
        assertFalse(ve);
        assertEq(lm, 10000);
        assertEq(vmul, 10000);
        assertEq(lf.factorySpecVersion(), "lf-v1");
        assertEq(vf.factorySpecVersion(), "pl-v1");
        emit log("Both fresh factories disabled; no admin call");
    }

    // Independent V2 quote probe against the fork. Refuse unexpected rates, selectors or floors.
    function defaultFloor() internal returns (uint256 required) {
        (bool enabled, uint256 usd) = FactoryViews(portalAddr).launchQuoteConfig(0, address(0));
        assertTrue(enabled);
        assertEq(usd, 600 ether);
        IPortalTypes.CreateTaxTokenParams memory p;
        p.name = "ZeroBook";
        p.symbol = "TEST";
        p.meta = "meta";
        p.totalSupply = 1_000_000 ether;
        p.poolQuote = 1;
        p.poolToken = p.totalSupply / 2;
        p.salt = _mineSalt("ZeroBookProbe97");
        p.buyTaxRate = 300;
        p.sellTaxRate = 500;
        p.taxDuration = 30 days;
        p.antiFarmerDuration = 1 days;
        p.feeConfigs = new IPortalTypes.FeeConfig[](1);
        p.feeConfigs[0] = IPortalTypes.FeeConfig(IPortalTypes.FeeSlotType.DEFLATION, 10000, "");
        Distribution memory d;
        d.target = DistributionTarget.EXPLICIT;
        d.strategy = address(this);
        d.amount = uint128(p.totalSupply - p.poolToken);
        IPortalTypes.CreatorBuyParams memory cb;
        vm.prank(creator);
        (bool ok, bytes memory reason) =
            portalAddr.call{value: 1}(abi.encodeCall(IPortal.launchTaxTokenV2, (p, d, cb)));
        assertFalse(ok);
        assertEq(reason.length, 68);
        assembly ("memory-safe") { required := mload(add(reason, 68)) }
        assertEq(reason, abi.encodeWithSignature("LaunchLiquidityTooLow(uint256,uint256)", 600, required));
        assertEq(required, 1500 ether);
        emit log_named_uint("Default floor USD", required / 1 ether);
    }

    function test_12_defaultFullJourney() public {
        assertNotEnabled();
        load("B");
        journey(false);
    }

    function test_13_defaultFloorA() public {
        assertNotEnabled();
        assertEq(defaultFloor(), 1500 ether);
        ready();
        Proof memory p = get(".clearing");
        prepareSettle(p);
        vm.expectRevert(
            abi.encodeWithSignature("LaunchLiquidityTooLow(uint256,uint256)", 1380 ether, 1500 ether)
        );
        settleRaw(p);
        assertFalse(l.launched());
        refundAll();
    }

    function test_14_defaultFloorC() public {
        assertEq(defaultFloor(), 1500 ether);
        load("C");
        ready();
        Proof memory p = get(".clearing");
        prepareSettle(p);
        vm.expectRevert(
            abi.encodeWithSignature("LaunchLiquidityTooLow(uint256,uint256)", 600 ether, 1500 ether)
        );
        settleRaw(p);
        assertFalse(l.launched());
        refundAll();
    }

    function journey(bool legacy) internal {
        launch();
        assertTrue(l.launched());
        assertEq(uint16(uint160(l.token())), 0x7777);
        assertEq(v.launcher(), address(l));
        assertEq(v.token(), l.token());
        Pair pool = Pair(l.pool());
        (uint256 x, uint256 y,) = pool.getReserves();
        if (pool.token0() != wbnb) (x, y) = (y, x);
        if (legacy) assertEq(x, 2.3 ether);
        else assertEq(x, 3 ether);
        assertEq(y, 500000 ether);
        assertEq(x * 5000 ether, y * uint256(l.price()) * 1e15);
        if (legacy) assertEq(l.price(), 23);
        else assertEq(l.price(), 30);
        assertEq(l.raised(), x);
        emit log_named_uint("P", l.price());
        emit log_named_uint("WBNB", x);
        emit log_named_uint("pool tokens", y);
        IERC20 token = IERC20(l.token());
        assertEq(token.balanceOf(address(l)), y);
        assertEq(token.balanceOf(address(0xdead)), 0);
        epoch(1);
        Proof memory w = get(".winner");
        address relay = addr(w.pi[5]);
        address dest = addr(w.pi[4]);
        assertTrue(relay != dest && relay != bidder(31) && dest != bidder(31));
        assertEq(vm.getNonce(dest), 0);
        assertEq(dest.code.length, 0);
        assertEq(dest.balance, 0);
        assertEq(token.balanceOf(dest), 0);
        vm.prank(relay);
        claim(w);
        assertEq(vm.getNonce(dest), 0);
        emit log_named_uint("Relayed refund wei", dest.balance);
        emit log_named_uint("Relayer fee wei", relay.balance);
        assertEq(token.balanceOf(addr(w.pi[4])), 50000 ether);
        if (legacy) assertEq(addr(w.pi[4]).balance, 0.77 ether - 1e14);
        else assertEq(addr(w.pi[4]).balance, 0.7 ether - 1e14);
        assertEq(addr(w.pi[5]).balance, 1e14);
        Proof memory loser = get(".loser");
        claim(loser);
        assertEq(token.balanceOf(addr(loser.pi[4])), 0);
        assertEq(addr(loser.pi[4]).balance, 1 ether);
        Proof memory f = get(".first");
        Proof memory s = get(".second");
        assertTrue(f.pi[3] != s.pi[3] && f.pi[5] != s.pi[5]);
        assertEq(addr(f.pi[6]), relay);
        assertTrue(addr(f.pi[5]) != relay && addr(f.pi[5]) != dest);
        assertEq(addr(f.pi[5]).code.length, 0);
        assertEq(vm.getNonce(addr(f.pi[5])), 0);
        assertEq(addr(f.pi[5]).balance, 0);
        vm.prank(relay);
        dividend(f);
        assertEq(vm.getNonce(addr(f.pi[5])), 0);
        assertEq(addr(f.pi[5]).balance, v.epochPot(1) / 10);
        emit log_named_uint("dividend 1", addr(f.pi[5]).balance);
        epoch(2);
        assertEq(addr(s.pi[6]), relay);
        assertTrue(addr(s.pi[5]) != relay && addr(s.pi[5]) != dest);
        assertEq(addr(s.pi[5]).code.length, 0);
        assertEq(vm.getNonce(addr(s.pi[5])), 0);
        assertEq(addr(s.pi[5]).balance, 0);
        vm.prank(relay);
        dividend(s);
        assertEq(vm.getNonce(addr(s.pi[5])), 0);
        assertEq(addr(s.pi[5]).balance, v.epochPot(2) / 10);
        emit log_named_uint("dividend 2", addr(s.pi[5]).balance);
    }

    function test_02_forgedClearingProofReverts() public {
        ready();
        Proof memory p = get(".forged");
        prepareSettle(p);
        vm.expectRevert();
        settleRaw(p);
    }

    function test_03_omittedBidReverts() public {
        ready();
        Proof memory p = get(".omitted");
        prepareSettle(p);
        vm.expectRevert();
        settleRaw(p);
    }

    function test_04_wrongPriceOrRaisedReverts() public {
        ready();
        Proof memory p = get(".clearing");
        prepareSettle(p);
        p.pi[35] = bytes32(uint256(24));
        vm.expectRevert();
        settleRaw(p);
        p.pi[35] = bytes32(uint256(23));
        p.pi[38] = bytes32(uint256(2299));
        vm.expectRevert();
        settleRaw(p);
    }

    function test_05_doubleClaimReverts() public {
        load("B");
        launch();
        Proof memory p = get(".winner");
        claim(p);
        vm.expectRevert();
        claim(p);
    }

    function test_06_doubleDividendSameEpochReverts() public {
        load("B");
        launch();
        epoch(1);
        Proof memory p = get(".first");
        dividend(p);
        vm.expectRevert();
        dividend(p);
    }

    function test_07_claimRecipientFrontrunReverts() public {
        load("B");
        launch();
        Proof memory p = get(".winner");
        p.pi[4] = bytes32(uint256(1234));
        vm.expectRevert();
        claim(p);
    }

    function test_08_vaultFactoryRejectsForeignLauncher() public {
        IPortalTypes.FeeConfig[] memory fees = new IPortalTypes.FeeConfig[](2);
        fees[0] = IPortalTypes.FeeConfig({
            feeType: IPortalTypes.FeeSlotType.VAULT,
            bps: 8000,
            configData: abi.encode(
                IPortalTypes.FeeConfigVault({
                    vaultFactory: address(vf), vaultData: abi.encode(creator, uint16(6000))
                })
            )
        });
        fees[1] =
            IPortalTypes.FeeConfig({feeType: IPortalTypes.FeeSlotType.DEFLATION, bps: 2000, configData: ""});
        IPortalTypes.CreateTaxTokenParams memory p;
        p.name = "Stranger";
        p.symbol = "STR";
        p.meta = "bafkreig4y5nwb4izyilbbmiydumvkld446d4k7j4ohg3x3q2lfel3fo4yq";
        p.totalSupply = 1_000_000 ether;
        p.salt = _mineSalt("crowd-stranger");
        p.poolQuote = 10 ether;
        p.poolToken = 1_000_000 ether;
        p.buyTaxRate = 300;
        p.sellTaxRate = 500;
        p.taxDuration = 30 days;
        p.antiFarmerDuration = 1 days;
        p.feeConfigs = fees;
        Distribution memory d;
        IPortalTypes.CreatorBuyParams memory noBuy;
        vm.prank(creator);
        vm.expectRevert(abi.encodeWithSelector(ZeroBookVaultFactory.NotFromLauncherFactory.selector, creator));
        portal.launchTaxTokenV2{value: 10 ether}(p, d, noBuy);
    }

    function refundAll() internal {
        vm.warp(l.bidEnd() + 1 days);
        l.enableRefunds();
        uint256 n = l.count();
        for (uint256 i; i < n; i++) {
            vm.prank(bidder(i));
            l.withdraw(i);
            assertEq(bidder(i).balance, 1 ether);
        }
        Proof memory p = get(".clearing");
        vm.expectRevert();
        settleRaw(p);
    }

    function test_09_timeoutRefund() public {
        ready();
        refundAll();
    }

    function test_10_launchFloor() public {
        discountOnLocalFork();
        load("C");
        ready();
        Proof memory p = get(".clearing");
        prepareSettle(p);
        vm.expectRevert(
            abi.encodeWithSignature("LaunchLiquidityTooLow(uint256,uint256)", 600 ether, 750 ether)
        );
        settleRaw(p);
        assertFalse(l.launched());
        assertEq(l.raised(), 0);
        assertEq(address(l).balance, 32 ether);
        refundAll();
    }

    function test_11_bidRejections() public {
        create();
        Proof memory p = get(".bids[0]");
        vm.expectRevert();
        sendBid(p, 1);
        p.data[100] ^= bytes1(uint8(1));
        vm.expectRevert();
        sendBid(p, 1 ether);
        uint256 snap = StateSnapshots(address(vm)).snapshotState();
        Proof memory q = get(".bids[1]");
        sendBid(q, 1 ether);
        vm.expectRevert();
        sendBid(q, 1 ether);
        assertTrue(StateSnapshots(address(vm)).revertToState(snap));
        fill();
        load("B");
        Proof memory extra = get(".bids[0]");
        vm.expectRevert(ZeroBookLauncher.InvalidBid.selector);
        sendBid(extra, 1 ether);
        vm.warp(l.bidEnd());
        vm.expectRevert(ZeroBookLauncher.Closed.selector);
        sendBid(extra, 1 ether);
    }

    function test_15_settleWithoutPackagesReverts() public {
        ready();
        Proof memory p = get(".clearing");
        vm.expectRevert(ZeroBookLauncher.PackagesRequired.selector);
        l.settle(p.data, uint64(uint256(p.pi[35])), uint64(uint256(p.pi[38])), uint64(uint256(p.pi[39])), p.pi[40]);
        assertFalse(l.launched());
        assertEq(address(l).balance, 32 ether);
    }

    function test_16_missingOrTamperedPackagesRejected() public {
        ready();
        vm.prank(creator);
        l.publishClaimPackage(0, bytes("slot-0-package"));
        bytes32[32] memory hashes;
        hashes[0] = sha256(bytes("slot-0-package"));
        bytes32 missingRoot = sha256(abi.encodePacked(hashes));
        bytes32 allocRoot = get(".clearing").pi[40];
        vm.prank(creator);
        vm.expectRevert(ZeroBookLauncher.PackagesRequired.selector);
        l.finalizeClaimPackages(missingRoot, allocRoot, hashes);

        for (uint256 i; i < 32; i++) {
            if (i == 0) continue;
            vm.prank(creator);
            l.publishClaimPackage(i, abi.encodePacked("slot-package", i));
            hashes[i] = sha256(abi.encodePacked("slot-package", i));
        }
        hashes[0] = sha256(bytes("tampered-package"));
        bytes32 tamperedRoot = sha256(abi.encodePacked(hashes));
        vm.prank(creator);
        vm.expectRevert(ZeroBookLauncher.PackageRootMismatch.selector);
        l.finalizeClaimPackages(tamperedRoot, allocRoot, hashes);
    }

    function test_17_publishedPackagesThenClaim() public {
        load("B");
        ready();
        string memory packs = vm.readFile("test/fixtures/B.packages.json");
        bytes32[32] memory hashes;
        for (uint256 i; i < 32; i++) {
            bytes memory ct = vm.parseJsonBytes(packs, string.concat(".packages[", vm.toString(i), "].blob"));
            vm.prank(creator);
            l.publishClaimPackage(i, ct);
            hashes[i] = sha256(ct);
            assertEq(l.packageHash(i), hashes[i]);
            assertGt(l.claimPackage(i).length, 0);
        }
        bytes32 root = vm.parseJsonBytes32(packs, ".packageRoot");
        bytes32 allocRoot = vm.parseJsonBytes32(packs, ".allocRoot");
        assertEq(root, sha256(abi.encodePacked(hashes)));
        vm.prank(creator);
        l.finalizeClaimPackages(root, allocRoot, hashes);
        vm.warp(block.timestamp + l.PACKAGE_CHECK_DELAY());
        settle(get(".clearing"));
        assertTrue(l.launched());
        assertEq(l.packageRoot(), root);
        assertEq(l.claimPackage(31), vm.parseJsonBytes(packs, ".packages[31].blob"));
        claim(get(".winner"));
        assertEq(IERC20(l.token()).balanceOf(addr(get(".winner").pi[4])), 50000 ether);
    }

    function cheapLaunch(string memory name, uint256 n, uint32 duration) internal {
        assertNotEnabled();
        load(name);
        createFor(duration);
        fillN(n);
        vm.warp(l.bidEnd());
        settle(get(".clearing"));
        assertTrue(l.launched());
        assertGe(l.raised(), 2.5 ether);
        Pair pool = Pair(l.pool());
        (uint256 x, uint256 y,) = pool.getReserves();
        if (pool.token0() != wbnb) (x, y) = (y, x);
        assertEq(x, l.raised());
        assertEq(x * 5000 ether, y * uint256(l.price()) * 1e15);
        emit log_named_uint("cheap bidders", n);
        emit log_named_uint("cheap locked wei", n * 1 ether + 0.005 ether);
        emit log_named_uint("cheap raised wei", l.raised());
        emit log_named_uint("cheap duration", duration);
        emit log_named_uint("cheap anonymity", n);
        claim(get(".winner"));
    }

    function test_18_cheapDemoEightBidders() public {
        cheapLaunch("D8", 8, 1 hours);
    }

    function test_19_cheapDemoSixBidders() public {
        cheapLaunch("D6", 6, 1 hours);
    }

    function test_20_cheapDemoThreeBidders() public {
        cheapLaunch("D3", 3, 1 hours);
    }

    function test_21_twoBiddersMissFloor() public {
        assertEq(defaultFloor(), 1500 ether);
        load("D2");
        createFor(1 hours);
        fillN(2);
        vm.warp(l.bidEnd());
        Proof memory p = get(".clearing");
        commitDummyPackages(p.pi[40]);
        vm.expectRevert();
        l.settle(p.data, uint64(uint256(p.pi[35])), uint64(uint256(p.pi[38])), uint64(uint256(p.pi[39])), p.pi[40]);
        assertFalse(l.launched());
        refundAll();
    }
}

interface StateSnapshots {
    function snapshotState() external returns (uint256);
    function revertToState(uint256) external returns (bool);
}

interface ProxyOwner {
    function owner() external view returns (address);
}
