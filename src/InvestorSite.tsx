import { ContentProvider } from './content';
import { LegalPage, legalPageFor } from './sections/LegalPage';
import { InvestorProposal } from './pages/InvestorProposal';
import { applyPageMeta } from './pages/routes';
export default function InvestorSite(){
 const legal=legalPageFor(location.pathname);
 applyPageMeta('investors');
 return <ContentProvider>{legal?<LegalPage page={legal}/>:<InvestorProposal/>}</ContentProvider>;
}
