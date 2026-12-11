import type {Db} from '../Database/prisma.js';

/**
 * Atomically increments and returns the next value for `key`.
 * MySQL: INSERT ... ON DUPLICATE KEY UPDATE locks the counter row until the surrounding
 * transaction commits, so concurrent registrations never receive the same number.
 * Call it inside the transaction that inserts the numbered row.
 */
export async function nextValue(db:Db,key:string,start=1):Promise<number>{
 await db.$executeRaw`INSERT INTO number_sequences (\`key\`, value) VALUES (${key}, ${start}) ON DUPLICATE KEY UPDATE value = value + 1`;
 const rows=await db.$queryRaw<{value:number}[]>`SELECT value FROM number_sequences WHERE \`key\` = ${key}`;
 return Number(rows[0].value);
}

export const pad=(n:number,width:number)=>String(n).padStart(width,'0');
export const yearShort=(d=new Date())=>String(d.getFullYear()).slice(-2);
