(async function(){'use strict';
const status=document.getElementById('connectStatus'),choices=document.getElementById('connectChoices'),back=document.getElementById('connectBack');
try{
 const setup=await BilliardsHostRelay.complete();
 back.href=setup.returnTo;status.textContent='Choose your Workers Free account. The Trainer won’t upgrade your plan or add billing.';
 for(const account of setup.accounts){
  const b=document.createElement('button');b.type='button';b.textContent='Use '+(account.name||'this account');
  b.onclick=async()=>{
   for(const item of choices.children)item.disabled=true;
   status.textContent='Setting up your personal relay…';
   try{await setup.deploy(account.id);location.replace(setup.returnTo);}
   catch(e){status.textContent=e.message;for(const item of choices.children)item.disabled=false;}
  };
  choices.append(b);
 }
}catch(e){status.textContent=e.message;}
})();
