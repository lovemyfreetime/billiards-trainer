/* Merge narrowly scoped public routes into unmodified administrator exports.
   Run locally only: never commit exports containing a private tester grant. */
'use strict';
const fs=require('node:fs'),path=require('node:path');
const primary=JSON.parse(fs.readFileSync(path.join(__dirname,'public-rtdb.rules.json'),'utf8'));
const standby=fs.readFileSync(path.join(__dirname,'public-firestore.rules.fragment'),'utf8');
function merge(rtdb,firestore){
 const main=JSON.parse(rtdb),rules=main.rules;
 if(rules?.['.read']!==false||rules?.['.write']!==false||Object.hasOwn(rules,'cuePlayPublicV1'))throw Error('Refusing to replace existing or non-private root rules');
 if(!/rules_version\s*=\s*'2';/.test(firestore)||!firestore.includes('match /databases/{database}/documents')||/cuePlayPublicRoomsV1/.test(firestore))throw Error('Unexpected Firestore baseline');
 const footer=/\n(\s{2}\}\n\}\s*)$/;
 if(!footer.test(firestore))throw Error('Could not identify the Firestore rules footer');
 return {rtdb:JSON.stringify({...main,rules:{...rules,cuePlayPublicV1:primary}},null,2)+'\n',firestore:firestore.replace(footer,(_,end)=>'\n'+standby+'\n'+end)};
}
module.exports={merge};
