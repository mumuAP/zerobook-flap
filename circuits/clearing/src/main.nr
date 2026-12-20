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
fn main(price: [u64;32], qty: [u64;32], tag: [Field;32], commits: pub [Field;32],
    tranche: pub u64, deposit_ticks: pub u64, reserve_price: pub u64, clearing_price: pub u64,
    auction_id: pub Field, chain_id: pub Field) -> pub (u64,u64,Field) {
    assert(auction_id != 0); assert(chain_id != 0);
    assert(reserve_price >= 1); assert(clearing_price >= reserve_price);
    let mut above: u128 = 0;
    let mut marginal: u128 = 0;
    for i in 0..32 {
        let p = price[i]; let q = qty[i];
        if commits[i] == 0 {
            assert(p == 0); assert(q == 0); assert(tag[i] == 0);
        } else {
            assert(p > 0); assert(q > 0); assert(tag[i] != 0);
            assert(commits[i] == hash([1,p as Field,q as Field,tag[i]]));
            assert((p as u128)*(q as u128) <= deposit_ticks as u128);
        }
        for j in 0..i { assert((tag[i] == 0) | (tag[i] != tag[j])); }
        if p > clearing_price { above += q as u128; }
        if p == clearing_price { marginal += q as u128; }
    }
    let target = tranche as u128;
    assert(above < target);
    assert((above + marginal >= target) | (clearing_price == reserve_price));
    let left = if target-above < marginal { target-above } else { marginal };
    let denom = if marginal == 0 { 1 } else { marginal };
    let mut sold: u64 = 0;
    let mut nodes: [Field;32] = [0;32];
    for i in 0..32 {
        let mut a: u64 = 0;
        if price[i] > clearing_price { a = qty[i]; }
        if price[i] == clearing_price { a = ((qty[i] as u128)*left/denom) as u64; }
        sold += a;
        if commits[i] != 0 { nodes[i] = hash([2,tag[i],a as Field]); }
    }
    assert(sold > 0);
    for level in 0..5 {
        for j in 0..(16 >> level) { nodes[j] = hash([3,nodes[j*2],nodes[j*2+1]]); }
    }
    (sold*clearing_price,sold,nodes[0])
}
