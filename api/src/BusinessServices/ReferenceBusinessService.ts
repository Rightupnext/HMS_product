import {prisma} from '../Database/prisma.js';
import {ReferenceRepository} from '../Repositories/ReferenceRepository.js';

export const ReferenceBusinessService={
 async doctors(){return (await ReferenceRepository.doctors(prisma)).map(d=>({id:d.code,name:d.name,department:d.department?.name}))},
 async departments(){return (await ReferenceRepository.departments(prisma)).map(d=>({id:d.code,name:d.name}))},
 async health(){try{await prisma.$queryRaw`SELECT 1`;return true}catch{return false}},
};
