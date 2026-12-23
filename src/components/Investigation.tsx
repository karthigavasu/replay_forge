import { Bug, ChevronRight } from 'lucide-react';
import { demoInvestigation } from '../data/investigation';

export function InvestigationCard({ onOpen }: { onOpen: () => void }) {
  return <button className="investigation-card" onClick={onOpen}>
    <div className="investigation-card-top">
      <span className="bug-icon"><Bug size={17}/></span>
      <span className="investigation-id">{demoInvestigation.id} <i/> CART / TOTALS</span>
      <span className="investigation-state"><i/> DEMO IN PROGRESS</span>
      <ChevronRight className="investigation-arrow" size={17}/>
    </div>
    <h3>Cart total includes a removed product</h3>
    <p>{demoInvestigation.report}</p>
    <div className="investigation-card-bottom">
      <span className="card-avatar">JD</span><span>Jordan Davis</span><i/><span>Updated just now</span>
      <span className="progress-info">3 of 4 sample steps <span className="card-progress"><i/></span></span>
    </div>
  </button>;
}
