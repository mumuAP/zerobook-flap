// SPDX-License-Identifier: MIT
// Flap integration adapted from flap-sh/FlapPoolLaunchVaultExample, 29334f6.
pragma solidity ^0.8.26;
import {IPortalTypes, IPortal} from "src/flap/IPortal.sol";
import {Initializable} from "@openzeppelin-contracts-upgradeable/proxy/utils/Initializable.sol";
import {SafeTransferLib} from "solady/utils/SafeTransferLib.sol";
import {LauncherBase} from "src/flap/LauncherBase.sol";
import {Distribution, DistributionTarget} from "src/flap/Distribution.sol";
import {IStrategy} from "src/flap/IStrategy.sol";
import {LaunchExtensionHelper} from "src/flap/LaunchExtensionHelper.sol";
import {LauncherDescription} from "src/flap/LauncherHelper.sol";
import {ZeroBookTypes as Z, ZeroBookConfig, Payments} from "./ZeroBookTypes.sol";
import {ReentrancyGuard} from "solady/utils/ReentrancyGuard.sol";

contract ZeroBookLauncher is LauncherBase, Initializable, Payments, IStrategy, ReentrancyGuard {
    using SafeTransferLib for address;
    ZeroBookConfig internal c;
    address public hub;
    address public creator;
    address public token;
    address public pool;
    uint256 public bidEnd;
    uint256 public count;
    uint256 public raised;
    bool public launching;
    bool public launched;
    bool public refunds;
    uint64 public sold;
    uint64 public price;
    bytes32 public allocRoot;
    address[4] public verifiers;
    bytes32[32] public commits;
    address[32] public depositor;
    mapping(bytes32 => bool) public seen;
    mapping(uint256 => bytes) internal claimPackageBytes;
    bytes32[32] public packageHash;
    bytes32 public packageRoot;
    bytes32 public packageAllocRoot;
    uint64 public packagesCommittedAt;
    uint32 public constant PACKAGE_CHECK_DELAY = 1 hours;
    error InvalidBid();
    error Closed();
    error InvalidSettlement();
    error Unauthorized();
    error PackagesRequired();
    error PackagesAlreadyCommitted();
    error PackageRootMismatch();
    error PackageWindow();
    event BidPlaced(uint256 indexed slot, bytes32 commitment, bytes32[3] ct, bytes32 ephX, bytes32 ephY);
    event Settled(uint64 price, uint64 raisedTicks, uint64 sold, bytes32 root, address token, address pool);
    event Burned(uint256 amount);
    event RefundsEnabled();
    event Refunded(uint256 slot, address who, uint256 amount);
    event ClaimPackagePublished(uint256 indexed slot, bytes32 hash);
    event ClaimPackagesCommitted(bytes32 root, bytes32 allocRoot);

    constructor() {
        _disableInitializers();
    }

    function initialize(address h, address owner, ZeroBookConfig calldata cfg, address[4] calldata vs)
        external
        payable
        initializer
    {
        if (msg.value != IPortal(h).SALT_LOCK_FEE() || owner == address(0)) revert Unauthorized();
        hub = h;
        creator = owner;
        c = cfg;
        verifiers = vs;
        bidEnd = block.timestamp + cfg.bidDuration;
        IPortal(h).lockSalt{value: msg.value}(cfg.salt, uint8(IPortalTypes.LaunchKind.DIRECT_V2_POOL_TAX));
    }

    function config() external view returns (ZeroBookConfig memory) {
        return c;
    }

    function _getHub() internal view override returns (address) {
        return hub;
    }

    function _description() internal view override returns (LauncherDescription memory d) {
        d.name = c.name;
        d.symbol = c.symbol;
        d.targetRaise = c.minRaiseWei;
        d.poolTokenRatio = uint256(launched ? sold : c.tranche) * c.lotSize * 1e18 / Z.TOTAL_SUPPLY;
        d.titleZh = unicode"密封竞价";
        d.titleEn = "ZeroBook Launch";
        d.summaryZh = unicode"等额保证金，统一清算价，按期领取分红。";
        d.summaryEn = "Uniform deposits and a single clearing price. Pool ratio is a cap until settlement.";
    }

    function deposit() public view returns (uint256) {
        return uint256(c.depositTicks) * c.priceTickWei;
    }

    function bid(bytes32 commitment, bytes32[3] calldata ct, bytes32 x, bytes32 y, bytes calldata proof)
        external
        payable
        nonReentrant
    {
        if (refunds || block.timestamp >= bidEnd) revert Closed();
        if (msg.value != deposit() || count >= Z.MAX_BIDS || commitment == 0 || seen[commitment]) {
            revert InvalidBid();
        }
        bytes32[] memory p = new bytes32[](11);
        p[0] = commitment;
        p[1] = bytes32(uint256(c.depositTicks));
        p[2] = c.chPkX;
        p[3] = c.chPkY;
        p[4] = x;
        p[5] = y;
        for (uint256 i; i < 3; i++) {
            p[6 + i] = ct[i];
        }
        p[9] = bytes32(c.auctionId);
        p[10] = bytes32(block.chainid);
        _verify(verifiers[0], proof, p);
        seen[commitment] = true;
        uint256 slot = count++;
        depositor[slot] = msg.sender;
        commits[slot] = commitment;
        emit BidPlaced(slot, commitment, ct, x, y);
    }

    function settle(bytes calldata proof, uint64 P, uint64 ticks, uint64 S, bytes32 root)
        external
        nonReentrant
    {
        if (block.timestamp < bidEnd || block.timestamp >= bidEnd + c.settleWindow || refunds || launched) {
            revert Closed();
        }
        raised = uint256(ticks) * c.priceTickWei;
        if (S == 0 || S > c.tranche || uint256(S) * P != ticks || raised < c.minRaiseWei) {
            revert InvalidSettlement();
        }
        bytes32[] memory p = new bytes32[](41);
        for (uint256 i; i < 32; i++) {
            p[i] = commits[i];
        }
        p[32] = bytes32(uint256(c.tranche));
        p[33] = bytes32(uint256(c.depositTicks));
        p[34] = bytes32(uint256(c.reservePrice));
        p[35] = bytes32(uint256(P));
        p[36] = bytes32(c.auctionId);
        p[37] = bytes32(block.chainid);
        p[38] = bytes32(uint256(ticks));
        p[39] = bytes32(uint256(S));
        p[40] = root;
        if (packageRoot == bytes32(0) || root != packageAllocRoot) revert PackagesRequired();
        if (block.timestamp < uint256(packagesCommittedAt) + PACKAGE_CHECK_DELAY) revert PackageWindow();
        _verify(verifiers[1], proof, p);
        sold = S;
        price = P;
        allocRoot = root;
        launching = true;
        Distribution memory dist = Distribution(
            DistributionTarget.EXPLICIT, address(this), uint128(Z.TOTAL_SUPPLY - S * c.lotSize), ""
        );
        IPortalTypes.CreatorBuyParams memory cb;
        (address t, address pair) = IPortal(hub).launchTaxTokenV2{value: raised}(_buildParams(), dist, cb);
        if (token == address(0) || token != t || pair == address(0)) revert InvalidSettlement();
        pool = pair;
        launching = false;
        launched = true;
        emit Settled(P, ticks, S, root, t, pair);
    }

    function initializeDistribution(address t, uint256 amount, bytes calldata, bytes32)
        external
        override
        onlyHub
    {
        (uint256 poolAmount, uint256 burn) = Z.distribution(sold, c.lotSize);
        if (!launching || token != address(0) || amount != Z.TOTAL_SUPPLY - poolAmount) {
            revert Unauthorized();
        }
        token = t;
        t.safeTransferFrom(msg.sender, address(this), amount);
        if (burn != 0) t.safeTransfer(address(0xdead), burn);
        emit Burned(burn);
        emit FlapDistributionInitialized(t, amount);
    }

    function claim(
        bytes calldata proof,
        bytes32 id,
        uint64 alloc,
        address recipient,
        address relayer,
        uint256 fee
    ) external nonReentrant {
        if (!launched) revert Closed();
        bytes32[] memory p = new bytes32[](8);
        p[0] = bytes32(uint256(alloc));
        p[1] = allocRoot;
        p[2] = id;
        p[3] = bytes32(c.auctionId);
        _redeem(
            verifiers[2],
            proof,
            p,
            id,
            recipient,
            relayer,
            fee,
            Z.refund(c.depositTicks, price, alloc, c.priceTickWei)
        );
        if (alloc > 0) token.safeTransfer(recipient, alloc * c.lotSize);
    }

    function claimPackage(uint256 slot) external view returns (bytes memory) {
        return claimPackageBytes[slot];
    }

    function publishClaimPackage(uint256 slot, bytes calldata ciphertext) external nonReentrant {
        if (msg.sender != creator) revert Unauthorized();
        if (refunds || launched || block.timestamp < bidEnd || packageRoot != bytes32(0)) revert Closed();
        if (slot >= count || ciphertext.length == 0 || packageHash[slot] != bytes32(0)) revert PackageRootMismatch();
        claimPackageBytes[slot] = ciphertext;
        packageHash[slot] = sha256(ciphertext);
        emit ClaimPackagePublished(slot, packageHash[slot]);
    }

    function finalizeClaimPackages(bytes32 root, bytes32 committedAllocRoot, bytes32[32] calldata hashes)
        external
        nonReentrant
    {
        if (msg.sender != creator) revert Unauthorized();
        if (refunds || launched || block.timestamp < bidEnd) revert Closed();
        if (packageRoot != bytes32(0)) revert PackagesAlreadyCommitted();
        if (root == bytes32(0) || committedAllocRoot == bytes32(0) || root != sha256(abi.encodePacked(hashes))) {
            revert PackageRootMismatch();
        }
        for (uint256 i; i < 32; i++) {
            if (i < count) {
                if (hashes[i] == bytes32(0) || claimPackageBytes[i].length == 0) revert PackagesRequired();
                if (hashes[i] != packageHash[i]) revert PackageRootMismatch();
            } else if (hashes[i] != bytes32(0) || packageHash[i] != bytes32(0)) {
                revert PackageRootMismatch();
            }
        }
        packageRoot = root;
        packageAllocRoot = committedAllocRoot;
        packagesCommittedAt = uint64(block.timestamp);
        emit ClaimPackagesCommitted(root, committedAllocRoot);
    }

    function enableRefunds() external nonReentrant {
        if (launched || refunds) revert Closed();
        if (
            block.timestamp < bidEnd + c.settleWindow && msg.sender != creator && msg.sender != _getGuardian()
        ) {
            revert Unauthorized();
        }
        refunds = true;
        emit RefundsEnabled();
    }

    function withdraw(uint256 slot) external nonReentrant {
        if (!refunds || depositor[slot] != msg.sender) revert Unauthorized();
        delete depositor[slot];
        uint256 amount = deposit();
        msg.sender.safeTransferETH(amount);
        emit Refunded(slot, msg.sender, amount);
    }

    function _buildParams() private view returns (IPortalTypes.CreateTaxTokenParams memory p) {
        p.name = c.name;
        p.symbol = c.symbol;
        p.meta = c.meta;
        p.totalSupply = Z.TOTAL_SUPPLY;
        p.salt = c.salt;
        p.quoteToken = address(0);
        p.dexId = 0;
        p.poolQuote = raised;
        p.poolToken = sold * c.lotSize;
        p.buyTaxRate = 300;
        p.sellTaxRate = 500;
        p.taxDuration = 30 days;
        p.antiFarmerDuration = 1 days;
        p.feeConfigs = _feeConfigs();
        p.exemptAddrs = new address[](0);
        (p.extensionID, p.extensionData) = LaunchExtensionHelper.encodeCreator(creator);
    }

    function _feeConfigs() private view returns (IPortalTypes.FeeConfig[] memory fees) {
        fees = new IPortalTypes.FeeConfig[](2);
        fees[0] = IPortalTypes.FeeConfig({
            feeType: IPortalTypes.FeeSlotType.VAULT,
            bps: 8000,
            configData: abi.encode(
                IPortalTypes.FeeConfigVault({
                    vaultFactory: c.vaultFactory, vaultData: abi.encode(address(this), c.winnersBps)
                })
            )
        });
        fees[1] =
            IPortalTypes.FeeConfig({feeType: IPortalTypes.FeeSlotType.LP_BPS, bps: 2000, configData: ""});
    }
}

