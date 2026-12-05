import { lazy, Suspense } from 'react';
import { Survey, ComingSoon } from './research/Survey';
const InvestorSite=lazy(()=>import('./InvestorSite'));
export function App(){
 const path=location.pathname.replace(/\/+$/,'')||'/';
 if(path==='/review')return <Survey/>;
 if(['/invest','/investors','/privacy','/confidentiality','/terms'].includes(path))return <Suspense fallback={<main className="research-page" style={{padding:32}} role="status">Loading…</main>}><InvestorSite/></Suspense>;
 document.title='KOLABA — Coming soon';
 return <ComingSoon/>;
}
