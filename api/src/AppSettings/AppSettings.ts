import 'dotenv/config';
import {readFileSync} from 'node:fs';
import {z} from 'zod';

// Typed application settings: defaults from appsettings.json, overridden by environment variables.
const fileSettings=JSON.parse(readFileSync(new URL('./appsettings.json',import.meta.url),'utf8'));

const schema=z.object({
 environment:z.enum(['development','test','production']),
 server:z.object({port:z.coerce.number().int().positive(),apiPrefix:z.string().startsWith('/')}),
 database:z.object({url:z.string().url({message:'DATABASE_URL must be a MySQL connection URL'})}),
 cors:z.object({origins:z.array(z.string())}),
 hospital:z.object({name:z.string(),timeZone:z.string()}),
 numbering:z.object({patientPrefix:z.string(),visitPrefix:z.string(),opVisitPrefix:z.string(),admissionPrefix:z.string(),appointmentPrefix:z.string(),counsellingPrefix:z.string(),tokenPrefix:z.string()}),
 limits:z.object({maxListSize:z.number().int().positive(),jsonBodyLimit:z.string()}),
});

const env=process.env;
const parsed=schema.safeParse({
 ...fileSettings,
 environment:env.NODE_ENV??'development',
 server:{...fileSettings.server,port:env.PORT??fileSettings.server.port},
 database:{url:env.DATABASE_URL},
 cors:{origins:env.CORS_ORIGINS?env.CORS_ORIGINS.split(',').map(s=>s.trim()).filter(Boolean):fileSettings.cors.origins},
});
if(!parsed.success){
 console.error('Invalid application settings:\n'+parsed.error.issues.map(i=>`  - ${i.path.join('.')}: ${i.message}`).join('\n'));
 process.exit(1);
}

export type AppSettings=z.infer<typeof schema>;
export const appSettings:AppSettings=Object.freeze(parsed.data);
