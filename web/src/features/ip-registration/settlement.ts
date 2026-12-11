export type AccountSettlement={settled:boolean;billCount:number;outstanding:number;pendingRefunds:number;reason:string};
export function calculateSettlement(bills:{id?:string;net?:number;gross:number;discount:number;paid:number;status:string;opIpNumber?:string;patientId:string;patientType?:string}[],credits:{billId?:string;approved:number;settled:number;patientId:string;opIpNumber?:string;status:string}[],refunds:{billId:string;status:string}[],admissionId:string,patientId:string):AccountSettlement{
 const relevant=bills.filter(b=>b.status!=='Cancelled'&&(b.opIpNumber===admissionId||b.patientId===patientId&&['IP','Inpatient'].includes(b.patientType??'')));
 const balances=new Map(relevant.map((b,i)=>[b.id??'bill-'+i,Math.max(0,Math.round(((b.net??b.gross-b.discount)-b.paid)*100))]));
 const creditBalances=new Map<string,number>();
 credits.filter(c=>c.patientId===patientId&&(!c.opIpNumber||c.opIpNumber===admissionId)&&!['Cancelled','Rejected'].includes(c.status)).forEach((c,i)=>{const key=c.billId??'credit-'+i;creditBalances.set(key,(creditBalances.get(key)??0)+Math.max(0,Math.round((c.approved-c.settled)*100)))});
 // Linked credit is a portion of the original bill debt, not an additional charge.
 for(const [key,amount] of creditBalances)balances.set(key,Math.max(balances.get(key)??0,amount));
 const outstanding=[...balances.values()].reduce((n,v)=>n+v,0)/100;
 const pendingRefunds=refunds.filter(r=>relevant.some(b=>(b as any).id===r.billId)&&['Pending Approval','Approved'].includes(r.status)).length;
 return{billCount:relevant.length,outstanding,pendingRefunds,settled:relevant.length>0&&outstanding===0&&pendingRefunds===0,reason:!relevant.length?'Billing clearance is not recorded.':outstanding?'Outstanding bills or credit balances must be settled.':pendingRefunds?'Pending refunds must be completed.':'Accounts settled'};
}
