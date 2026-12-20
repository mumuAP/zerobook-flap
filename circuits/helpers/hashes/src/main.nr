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
fn main() -> pub [Field;4] {
    [hash([1,2]),hash([1,2,3]),hash([1,2,3,4]),hash([1,2,3,4,5])]
}
