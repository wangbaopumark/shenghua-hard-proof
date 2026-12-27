'use strict'
const cp=require('node:child_process')
for(const args of [["surf_check.cjs","fjord_core.h"],["surf_check.cjs","shoal_core.h"],["check-scarlet.cjs"],["check-shield.cjs"],["check-opal-guard.cjs"],["lagoon_cells.cjs","shoal_core.h"],["check-couplings.cjs"]]){
 const x=cp.spawnSync(process.execPath,args,{cwd:__dirname,windowsHide:true,stdio:'inherit'})
 if(x.status!==0)throw Error('Failed '+args.join(' '))
}
console.log('Additional checks passed')
