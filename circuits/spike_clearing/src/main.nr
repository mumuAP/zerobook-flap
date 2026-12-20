global N: u32 = 32;
fn main(price: [u64; N], qty: [u64; N], secret: [Field; N], commits: pub [Field; N], clearing: pub u64, supply: pub u64, deposit: pub u64) -> pub (u64, Field) {
        let mut above: u64 = 0; let mut at_or_above: u64 = 0; let mut raised: u64 = 0;
        let mut alloc_leaves: [Field; N] = [0; N];
        for i in 0..N {
            let c = std::hash::pedersen_hash([price[i] as Field, qty[i] as Field, secret[i]]);
            assert(c == commits[i]);
            assert((price[i] as u128) * (qty[i] as u128) <= deposit as u128);
            if price[i] > clearing { above += qty[i]; }
            if price[i] >= clearing { at_or_above += qty[i]; }
        }
        assert(above < supply); assert(at_or_above >= supply);
        let marginal = at_or_above - above; let left = supply - above;
        for i in 0..N {
            let mut a: u64 = 0;
            if price[i] > clearing { a = qty[i]; }
            if price[i] == clearing { a = ((qty[i] as u128) * (left as u128) / (marginal as u128)) as u64; }
            raised += a * clearing;
            alloc_leaves[i] = std::hash::pedersen_hash([secret[i], a as Field]);
        }
        (raised, std::hash::pedersen_hash(alloc_leaves))
    }
