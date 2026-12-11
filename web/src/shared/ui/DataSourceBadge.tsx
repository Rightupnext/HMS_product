import React from 'react';
import {Tooltip} from 'antd';
import {useDataSource} from '../api/dataSource';
export function DataSourceBadge(){const source=useDataSource();if(source!=='server'&&source!=='unavailable')return null;return <Tooltip title={source==='server'?'Connected to the authenticated HMS API.':'The API/database is unavailable. Changes cannot be saved.'}><span className={'data-source '+source}><i/>{source==='server'?'HMS API · Role-based access':'HMS API unavailable'}</span></Tooltip>}
