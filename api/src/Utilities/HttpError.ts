/** An error that maps directly to an HTTP response. */
export class HttpError extends Error{
 constructor(public status:number,message:string,public details?:unknown){super(message)}
 static badRequest(message:string,details?:unknown){return new HttpError(400,message,details)}
 static notFound(what:string){return new HttpError(404,`${what} not found.`)}
 static conflict(message:string){return new HttpError(409,message)}
}
