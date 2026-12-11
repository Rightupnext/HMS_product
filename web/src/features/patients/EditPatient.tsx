import React from 'react';
import {Spin} from 'antd';
import {useResource} from '../../shared/hooks/useResource';
import {patientsApi} from './api';
import PatientRegistrationForm from './PatientRegistrationForm';
import type {DirectoryPatient} from './types';

/** Loads the patient's registration, then shows the registration form in edit mode. */
export default function EditPatient({patientId,onDone}:{patientId:string;onDone:(p?:DirectoryPatient)=>void}){
 const {data,error}=useResource(()=>patientsApi.get(patientId),[patientId]);
 if(error)return <div className="pm-empty"><h3>Patient not available</h3><p>{error.message}</p></div>;
 if(!data)return <div className="pp-loading"><Spin/></div>;
 return <PatientRegistrationForm key={patientId} mode="edit" initial={data.registration} onViewProfile={()=>onDone()} onBackToList={()=>onDone()} onUpdated={onDone}/>;
}
