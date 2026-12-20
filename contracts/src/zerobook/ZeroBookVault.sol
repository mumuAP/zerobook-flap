// SPDX-License-Identifier: MIT
// Flap integration adapted from flap-sh/FlapPoolLaunchVaultExample, 29334f6.
pragma solidity ^0.8.26;
import {Initializable} from "@openzeppelin-contracts-upgradeable/proxy/utils/Initializable.sol";
import {SafeTransferLib} from "solady/utils/SafeTransferLib.sol";
import {ReentrancyGuard} from "solady/utils/ReentrancyGuard.sol";
import {DirectLaunchVaultBase} from "src/flap/DirectLaunchVaultBase.sol";
import {VaultUISchema, VaultMethodSchema, FieldDescriptor} from "src/flap/IVaultSchemas.sol";
import {Payments} from "./ZeroBookTypes.sol";
import {ZeroBookLauncher} from "./ZeroBookLauncher.sol";

contract ZeroBookVault is DirectLaunchVaultBase, Initializable, Payments, ReentrancyGuard {
    address public token;
    address public launcher;
    address public creator;
    address public verifier;
    uint256 public auctionId;
    uint256 public sold;
    bytes32 public allocRoot;
    uint256 public winnersBps;
    uint256 public epochLength;
    uint256 public lastEpochClose;
    uint256 public currentEpoch;
    uint256 public totalRevenue;
    uint256 public pending;
    uint256 public accrued;
    uint256 private accounted;
    mapping(uint256 => uint256) public epochPot;
    event Revenue(uint256 amount);
    event Closed(uint256 indexed epoch, uint256 pot);
    event CreatorPaid(uint256 amount);
    error NotReady();

    constructor() {
        _disableInitializers();
    }

    function initialize(address t, address l, uint16 bps) external initializer {
        token = t;
        launcher = l;
        winnersBps = bps;
        ZeroBookLauncher a = ZeroBookLauncher(l);
        creator = a.creator();
        sold = a.sold();
        allocRoot = a.allocRoot();
        verifier = a.verifiers(3);
        auctionId = a.config().auctionId;
        epochLength = a.config().epochLength;
        lastEpochClose = block.timestamp;
        currentEpoch = 1;
    }
    receive() external payable {}

    function sync() external nonReentrant {
        _sync();
    }

    function _sync() private {
        uint256 fresh = address(this).balance - accounted;
        if (fresh > 0) {
            totalRevenue += fresh;
            pending += fresh;
            accounted += fresh;
            emit Revenue(fresh);
        }
    }

    function closeEpoch() external nonReentrant {
        if (block.timestamp < lastEpochClose + epochLength) revert NotReady();
        _sync();
        uint256 e = currentEpoch++;
        lastEpochClose = block.timestamp;
        uint256 pot = pending * winnersBps / 10000;
        epochPot[e] = pot;
        accrued += pending - pot;
        pending = 0;
        emit Closed(e, pot);
    }

    function claimDividend(
        bytes calldata proof,
        uint256 epoch,
        bytes32 id,
        uint64 alloc,
        address recipient,
        address relayer,
        uint256 fee
    ) external nonReentrant {
        if (epoch == 0 || epoch >= currentEpoch) revert NotReady();
        uint256 amount = epochPot[epoch] * alloc / sold;
        bytes32[] memory p = new bytes32[](9);
        p[0] = bytes32(uint256(alloc));
        p[1] = allocRoot;
        p[2] = bytes32(epoch);
        p[3] = id;
        p[4] = bytes32(auctionId);
        accounted -= amount;
        _redeem(verifier, proof, p, id, recipient, relayer, fee, amount);
    }

    function creatorClaim() external nonReentrant {
        uint256 amount = accrued;
        if (amount == 0) revert NotReady();
        accrued = 0;
        accounted -= amount;
        SafeTransferLib.safeTransferETH(creator, amount);
        emit CreatorPaid(amount);
    }

    function description() public pure override returns (string memory) {
        return "ZeroBook | Native trading tax shared by auction allocation each epoch.";
    }

    function vaultUISchema() public pure override returns (VaultUISchema memory s) {
        s.vaultType = "ZeroBookVault";
        s.description = "Proof-based epoch revenue";
        s.methods = new VaultMethodSchema[](6);
        s.methods[0].name = "currentEpoch";
        s.methods[0].description = "current epoch";
        s.methods[0].outputs = new FieldDescriptor[](1);
        s.methods[0].outputs[0] = FieldDescriptor("value", "uint256", "Result", 0);
        s.methods[1].name = "epochPot";
        s.methods[1].description = "epoch pot";
        s.methods[1].outputs = new FieldDescriptor[](1);
        s.methods[1].outputs[0] = FieldDescriptor("value", "uint256", "Result", 18);
        s.methods[2].name = "totalRevenue";
        s.methods[2].description = "total revenue";
        s.methods[2].outputs = new FieldDescriptor[](1);
        s.methods[2].outputs[0] = FieldDescriptor("value", "uint256", "Result", 18);
        s.methods[3].name = "nullifierUsed";
        s.methods[3].description = "nullifier used";
        s.methods[3].outputs = new FieldDescriptor[](1);
        s.methods[3].outputs[0] = FieldDescriptor("value", "bool", "Result", 0);
        s.methods[4].name = "closeEpoch";
        s.methods[4].description = "close epoch";
        s.methods[4].isWriteMethod = true;
        s.methods[5].name = "claimDividend";
        s.methods[5].description = "claim dividend";
        s.methods[5].isWriteMethod = true;
        s.methods[1].inputs = new FieldDescriptor[](1);
        s.methods[1].inputs[0] = FieldDescriptor("epoch", "uint256", "Closed epoch", 0);
        s.methods[3].inputs = new FieldDescriptor[](1);
        s.methods[3].inputs[0] = FieldDescriptor("id", "bytes32", "Epoch nullifier", 0);
        s.methods[5].inputs = new FieldDescriptor[](7);
        s.methods[5].inputs[0] = FieldDescriptor("proof", "bytes", "proof", 0);
        s.methods[5].inputs[1] = FieldDescriptor("epoch", "uint256", "epoch", 0);
        s.methods[5].inputs[2] = FieldDescriptor("nullifier", "bytes32", "nullifier", 0);
        s.methods[5].inputs[3] = FieldDescriptor("alloc", "uint64", "alloc", 0);
        s.methods[5].inputs[4] = FieldDescriptor("recipient", "address", "recipient", 0);
        s.methods[5].inputs[5] = FieldDescriptor("relayer", "address", "relayer", 0);
        s.methods[5].inputs[6] = FieldDescriptor("fee", "uint256", "fee", 0);
    }
}
