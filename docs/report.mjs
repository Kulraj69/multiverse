// Pure presentation helpers preserve evidence and distinguish incomplete audits.
export const REPORT_SCHEMA=7
export function auditSummary(a){
  if(!a)return 'Run UCI digits to compare against a pruned shortlist and check 365 unseen examples.'
  if(!a.baseline)return 'Earlier run · unpruned control · '+a.decision
  const c=a.control
  const prefix=a.decision+' · '+a.pass+'/'+a.total+' finalist checks'
  if(!c?.ratio||!c?.interval)return prefix+' · finalist failed timed correctness checks; no speed comparison'
  return prefix+' · '+c.ratio.toFixed(2)+'× vs pruned shortlist (95% interval '+c.interval.map(x=>x.toFixed(2)).join('–')+') · '+c.ms.toFixed(3)+' vs '+c.base.toFixed(3)+' ms / 12 queries'
}
export function matchedPeer(report,history){
  if(report?.schema!==REPORT_SCHEMA||!report?.final?.ratio)return null
  const policy=report.opts?.method
  if(!['evolve','matched'].includes(policy))return null
  return history.find(t=>t.schema===report.schema&&t.at!==report.at&&t.compute===report.compute&&t.release===report.release&&t.final?.ratio&&t.opts?.method===(policy==='evolve'?'matched':'evolve')&&t.opts.seed===report.opts.seed&&t.opts.kind===report.opts.kind&&t.opts.generations===report.opts.generations&&t.opts.at===report.opts.at&&JSON.stringify(t.opts.anchors||[])===JSON.stringify(report.opts.anchors||[]))||null
}
