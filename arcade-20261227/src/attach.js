// Apply the public arcade controls to a verified version of the original.
async function restore(entry,signal){
 const res=await fetch(entry.url,{signal,credentials:'omit',integrity:entry.integrity});
 if(!res.ok)throw Error('原作暫時無法讀取');
 const src=await res.blob();
 const out=entry.ops.map(r=>{
  if(typeof r!=='string')return src.slice(r[0],r[1]??undefined);
  const b=atob(r),v=new Uint8Array(b.length);
  for(let i=0;i<b.length;i++)v[i]=b.charCodeAt(i);
  return v
 });
 return new Blob(out)
}

(async()=>{
 try{
  const spec=JSON.parse(document.getElementById('spec').textContent);
  let doc=await (await restore(spec.patch)).text();
  for(const [a,b] of spec.subs)doc=doc.replaceAll(a,b);
  document.open();document.write(doc);document.close()
 }catch(e){console.error(e);parent.postMessage({type:'537-error',nonce:new URLSearchParams(location.search).get('instance')},'https://537sonic.cc')}
})();
