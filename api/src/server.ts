import {appSettings} from './AppSettings/AppSettings.js';
import {createApp} from './app.js';
import {prisma} from './Database/prisma.js';

// Entry point: start the HTTP server and shut down cleanly.
const server=createApp().listen(appSettings.server.port,process.env.HOST??'127.0.0.1',()=>{
 console.log(`HMS API listening on http://127.0.0.1:${appSettings.server.port}${appSettings.server.apiPrefix} (${appSettings.environment})`);
});

async function shutdown(signal:string){
 console.log(`${signal} received, shutting down...`);
 server.close(async()=>{await prisma.$disconnect();process.exit(0)});
 setTimeout(()=>process.exit(1),10_000).unref();
}
process.on('SIGINT',()=>void shutdown('SIGINT'));
process.on('SIGTERM',()=>void shutdown('SIGTERM'));
