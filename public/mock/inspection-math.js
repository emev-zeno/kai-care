function number(value){if(value===''||value===null||value===undefined)return null;const result=Number(value);return Number.isFinite(result)&&result>=0?result:null;}
export function wearPlan(input){
  const original=number(input.original),current=number(input.current),limit=number(input.limit),previous=number(input.previous),previousHours=number(input.previousHours),currentHours=number(input.currentHours);
  if(original===null||current===null)return {status:'needs_measurements'};
  if(original<=0||current>original)return {status:'invalid',message:'Original size must be positive, and current size cannot exceed it. Check that both measurements use the same point and method.'};
  const loss=original-current,percent=loss/original*100;
  if(limit===null)return {status:'measured',loss,percent,allowanceUsed:null,hoursToLimit:null,limitReached:false};
  if(limit>=original)return {status:'invalid',message:'The entered service limit must be below the original size.'};
  const limitReached=current<=limit,allowanceUsed=loss/(original-limit)*100;
  let hoursToLimit=null,wearRate=null;
  if(limitReached)hoursToLimit=0;
  else if(previous!==null&&previousHours!==null&&currentHours!==null){
    if(previous>original||previous<current||currentHours<=previousHours)return {status:'invalid',message:'The earlier measurement must be between the current and original sizes, and current hours must be later.'};
    wearRate=(previous-current)/(currentHours-previousHours);
    if(wearRate>0)hoursToLimit=(current-limit)/wearRate;
  }
  return {status:'measured',loss,percent,allowanceUsed,limitReached,hoursToLimit,wearRate};
}
export function costPlan(input){
  const rate=number(input.rate),hoursLow=number(input.hoursLow),hoursHigh=number(input.hoursHigh),partsLow=number(input.partsLow),partsHigh=number(input.partsHigh),callout=number(input.callout);
  if([rate,hoursLow,hoursHigh,partsLow,partsHigh].some(value=>value===null))return {status:'needs_assumptions'};
  if(hoursHigh<hoursLow||partsHigh<partsLow)return {status:'invalid',message:'The high estimate must be at least the low estimate.'};
  return {status:'estimated',low:rate*hoursLow+partsLow+(callout||0),high:rate*hoursHigh+partsHigh+(callout||0),rate,hoursLow,hoursHigh,partsLow,partsHigh,callout:callout||0,currency:'AUD',gstIncluded:false};
}
