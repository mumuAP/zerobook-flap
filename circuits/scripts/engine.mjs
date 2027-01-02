// Shared by the fixture generator and the browser worker. All quantities are integers.
export const DEMO='ZeroBook DEMO clearing house key - public, testnet only'
export const U=10n**15n
export const hex=bytes=>'0x'+Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('')
export const bytes=str=>Uint8Array.from(str.slice(2).match(/../g),x=>parseInt(x,16))
export const word=n=>bytes('0x'+BigInt(n).toString(16).padStart(64,'0'))
export const seed=async text=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))).slice(1))
export const random=()=>hex(crypto.getRandomValues(new Uint8Array(31)))
const split=n=>({lo:String(BigInt.asUintN(128,BigInt(n))),hi:String(BigInt(n)>>128n)})
const opts={verifierTarget:'evm'}
export function engine(api,artifacts,Noir,Backend){
 const noir={},backends={}
 const execute=(n,i)=>(noir[n]??=new Noir(artifacts[n])).execute(i)
 const run=async(n,i)=>(await execute(n,i)).returnValue
 const backend=n=>backends[n]??=new Backend(artifacts[n].bytecode,api)
 async function verify(n,p){
   return backend(n).verifyProof({proof:bytes(p.proof),publicInputs:p.pi},opts)
 }
 async function prove(n,i){
    const t=performance.now()
    const {witness,returnValue}=await execute(n,i)
    const proof=await backend(n).generateProof(witness,opts)
    const ms=Math.round(performance.now()-t)
    const item={proof:hex(proof.proof),pi:proof.publicInputs,ms}
    if(!await verify(n,item))throw Error(n+' verification failed')
    return {...item,result:returnValue}
 }
 const hash=async(...xs)=>hex((await api.poseidon2Hash({inputs:xs.map(word)})).hash)
 async function keys(){
    const key=split(await seed(DEMO))
    const [ch_pk_x,ch_pk_y]=await run('keygen',key)
    return {key,ch_pk_x,ch_pk_y}
 }
 async function bid(price,qty,secret,nonce,id){
    const {ch_pk_x,ch_pk_y}=await keys()
    const {lo:r_lo,hi:r_hi}=split(nonce)
    const input={price:String(price),qty:String(qty),secret,r_lo,r_hi,ch_pk_x,ch_pk_y,auction_id:String(id),chain_id:'97'}
    const [commitment,eph_x,eph_y,...ct]=await run('encrypt',input)
    return {...input,commitment,eph_x,eph_y,ct,deposit_ticks:'1000'}
 }
 async function open(book,id){
    const {key}=await keys()
    const rows=[]
    for(const {pi} of book){
       const [p,q,tag]=await run('decrypt',{...key,eph_x:pi[4],eph_y:pi[5],ct:pi.slice(6,9)})
       if(BigInt(await hash(1,p,q,tag))!==BigInt(pi[0])||BigInt(pi[9])!==BigInt(id)||Number(pi[10])!==97)throw Error('Wrong opening')
       rows.push({p:Number(p),q:Number(q),tag,commit:pi[0]})
    }
    while(rows.length<32)rows.push({p:0,q:0,tag:'0',commit:'0'})
    const demand=p=>rows.reduce((v,r)=>v+(r.p>=p?r.q:0),0)
    const P=Math.max(5,...rows.filter(r=>demand(r.p)>=100).map(r=>r.p))
    const above=demand(P+1), marginal=demand(P)-above, left=Math.min(100-above,marginal)
    const alloc=rows.map(r=>r.p>P?r.q:r.p===P?Math.floor(r.q*left/marginal):0)
    const sold=alloc.reduce((a,b)=>a+b,0)
    const layers=[[]]
    for(const [i,r] of rows.entries())layers[0].push(r.p?await hash(2,r.tag,alloc[i]):'0')
    for(let d=0;d<5;d++){
       const a=layers[d],b=[]
       for(let j=0;j<a.length;j+=2)b.push(await hash(3,a[j],a[j+1]))
       layers.push(b)
    }
    const root=layers[5][0]
    const input={price:rows.map(r=>String(r.p)),qty:rows.map(r=>String(r.q)),tag:rows.map(r=>r.tag),commits:rows.map(r=>r.commit),
      tranche:'100',deposit_ticks:'1000',reserve_price:'5',clearing_price:String(P),auction_id:String(id),chain_id:'97'}
    return {P,sold,raised:P*sold,root,input,layers,alloc,above,marginal,left}
 }
 async function spend(state,index,secret,recipient,epoch=0,fee=0){
    const {auction_id,chain_id}=state.input
    const path=state.layers.slice(0,5).map((a,d)=>a[(index>>d)^1])
    const index_bits=path.map((_,d)=>!!((index>>d)&1))
    const common={secret,path,index_bits,alloc:String(state.alloc[index]),alloc_root:state.root,auction_id,chain_id,recipient,relayer:'0xc0de4001',relayer_fee:String(fee)}
    return epoch?{...common,epoch:String(epoch),epoch_nullifier:await hash(7,secret,auction_id,epoch)}:
                 {...common,nullifier:await hash(6,secret,auction_id)}
 }
 async function spendFromPackage(plain,secret,recipient,epoch=0,fee=0){
    const path=plain.path
    const index_bits=plain.indexBits
    const common={secret,path,index_bits,alloc:String(plain.alloc),alloc_root:plain.allocRoot,auction_id:String(plain.auctionId),chain_id:String(plain.chainId),recipient,relayer:'0xc0de4001',relayer_fee:String(fee)}
    return epoch?{...common,epoch:String(epoch),epoch_nullifier:await hash(7,secret,plain.auctionId,epoch)}:
                 {...common,nullifier:await hash(6,secret,plain.auctionId)}
 }
 return {verify,prove,hash,keys,bid,open,spend,spendFromPackage,run}
}
