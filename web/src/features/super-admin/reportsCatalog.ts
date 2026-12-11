import {reportViews} from './operationsConfig';
export const reportCategories=['Patient & Registration','Appointments','Clinical & Nursing','IP & Bed Management','Laboratory & Diagnostics','Pharmacy','Central Store & Procurement','Billing & Finance','Surgery & OT','Administration & Management'];
export function reportCategory(title:string){
 if(title==='Appointment Report')return reportCategories[1];
 if(['Vitals Register','Diagnosis Report','Prescription Report'].includes(title))return reportCategories[2];
 if(['Admission Report','Discharge Report','Bed Occupancy Report'].includes(title))return reportCategories[3];
 if(title==='Investigation Register')return reportCategories[4];
 const r=reportViews.find(r=>r.title===title);
 return ({'Pharmacy & Inventory':reportCategories[5],'Purchase & Central Store':reportCategories[6],'Operation Theatre':reportCategories[8],Administration:reportCategories[9]} as Record<string,string>)[r?.category??'']??r?.category??reportCategories[0];
}
export const reportsInCategory=(category:string)=>reportViews.filter(r=>category==='All categories'||reportCategory(r.title)===category);
export function filterReportCatalog({category,search,mode,recent,frequent}:{category:string;search:string;mode:string;recent:string[];frequent:string[]}){
 const query=search.trim().toLowerCase();
 const rows=reportsInCategory(category).filter(r=>`${r.title} ${reportCategory(r.title)}`.toLowerCase().includes(query)&&(mode!=='recent'||recent.includes(r.key))&&(mode!=='frequent'||frequent.includes(r.key)));
 return mode==='recent'?rows.sort((a,b)=>recent.indexOf(a.key)-recent.indexOf(b.key)):rows;
}
export function reportExcel(rows:Record<string,unknown>[],columns:string[],label:(s:string)=>string,display:(v:unknown,k:string)=>string){
 const escape=(v:string)=>v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const table=[columns.map(label),...rows.map(row=>columns.map(k=>display(row[k],k)))];
 return '<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Report"><Table>'+table.map(row=>'<Row>'+row.map(value=>'<Cell><Data ss:Type="String">'+escape(value)+'</Data></Cell>').join('')+'</Row>').join('')+'</Table></Worksheet></Workbook>';
}
