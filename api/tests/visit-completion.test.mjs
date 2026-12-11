import assert from 'node:assert/strict';
import {validateTransitions} from '../dist/Clinical/validation.js';
const notes={complaints:'Software test',examination:'Recorded examination',diagnosis:'Recorded diagnosis',prescription:'',investigations:'',advice:'',followup:''};
const base={id:'TEST-VISIT',patientId:'TEST-PATIENT',status:'In progress',approved:false,checklist:false,notes};
for(const approved of [false,true])for(const checklist of [false,true]){
 const completed={...base,status:'Completed',approved,checklist};
 if(approved&&checklist)assert.doesNotThrow(()=>validateTransitions('visits',[{...base,approved,checklist}],[completed]));
 else assert.throws(()=>validateTransitions('visits',[base],[completed]));
}
const approved={...base,approved:true,checklist:true};
assert.doesNotThrow(()=>validateTransitions('visits',[base],[approved]));
assert.equal(approved.status,'In progress','Clinical approval does not complete a visit');
const completed={...approved,status:'Completed'};
assert.doesNotThrow(()=>validateTransitions('visits',[approved],[completed]));
assert.throws(()=>validateTransitions('visits',[completed],[{...completed,status:'In progress'}]));
assert.throws(()=>validateTransitions('visits',[completed],[{...completed,notes:{...notes,diagnosis:'Changed'}}]));
assert.throws(()=>validateTransitions('visits',[base],[{...approved,notes:{...notes,examination:''}}]));
console.log('PASS visit completion: all approval/checklist combinations, separate approval/completion, incomplete documentation and completed-record immutability.');
