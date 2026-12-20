fn hash<let N: u32>(input: [Field; N]) -> Field {
    let mut state: [Field; 4] = [0,0,0,(N as Field)*18446744073709551616];
    let mut i = 0;
    for j in 0..N {
        state[i] += input[j];
        i += 1;
        if i == 3 { state = std::hash::poseidon2_permutation(state); i = 0; }
    }
    if i != 0 { state = std::hash::poseidon2_permutation(state); }
    state[0]
}
fn main(secret: Field, path: [Field;5], index_bits: [bool;5], alloc: pub u64, alloc_root: pub Field,
    epoch: pub Field, epoch_nullifier: pub Field, auction_id: pub Field, recipient: pub Field,
    relayer: pub Field, relayer_fee: pub Field, chain_id: pub Field) {
    assert(secret != 0); assert(recipient != 0);
    relayer.assert_max_bit_size::<160>(); relayer_fee.assert_max_bit_size::<128>();
    let tag = hash([8,secret,auction_id,chain_id]);
    let mut node = hash([2,tag,alloc as Field]);
    for i in 0..5 {
        node = if !index_bits[i] { hash([3,node,path[i]]) } else { hash([3,path[i],node]) };
    }
    assert(node == alloc_root);
    assert(alloc > 0); assert(epoch_nullifier == hash([7,secret,auction_id,epoch]));
}

