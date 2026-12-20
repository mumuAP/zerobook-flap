use std::embedded_curve_ops::{EmbeddedCurvePoint, EmbeddedCurveScalar, fixed_base_scalar_mul, multi_scalar_mul};
fn scalar(lo: Field, hi: Field) -> EmbeddedCurveScalar {
    lo.assert_max_bit_size::<128>();
    hi.assert_max_bit_size::<120>();
    assert((lo != 0) | (hi != 0));
    EmbeddedCurveScalar {lo, hi}
}
fn stream(x: Field, y: Field, r: EmbeddedCurveScalar) -> [Field;3] {
    assert(y*y == x*x*x - 17);
    let s = multi_scalar_mul([EmbeddedCurvePoint {x,y}], [r]);
    let k = hash([4,s.x,s.y]);
    [hash([5,k,0]),hash([5,k,1]),hash([5,k,2])]
}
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
fn main(price: u64, qty: u64, secret: Field, r_lo: Field, r_hi: Field,
    ch_pk_x: Field, ch_pk_y: Field, auction_id: Field, chain_id: Field) -> pub [Field;6] {
    let r = scalar(r_lo,r_hi);
    let eph = fixed_base_scalar_mul(r);
    let pad = stream(ch_pk_x,ch_pk_y,r);
    let tag = hash([8,secret,auction_id,chain_id]);
    assert(tag != 0);
    let p = price as Field;
    let q = qty as Field;
    [hash([1,p,q,tag]),eph.x,eph.y,p+pad[0],q+pad[1],tag+pad[2]]
}

