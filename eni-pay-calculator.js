(function (root) {
"use strict";
const RATES = Object.freeze({ hourly:12.73, sundayExtra:12.73, evening:1.30, holidayEvening:2.60, pension:0.073, unemployment:0.0089, tax:0.055 });
function payrollPeriod(now) {
 const start = now.getDate() >= 20 ? new Date(now.getFullYear(),now.getMonth(),20) : new Date(now.getFullYear(),now.getMonth()-1,20);
 return {start,end:new Date(start.getFullYear(),start.getMonth()+1,19)};
}
function shiftOverlapHours(shifts,periodStart,periodEnd) {
 let overlap=0;
 for(const shift of shifts) {
  const day=shift.datum instanceof Date?shift.datum:new Date(shift.datum);
  if(day<periodStart||day>periodEnd||day.getDay()!==0||shift.unnepnap!==true) continue;
  const start=new Date(shift.start),end=new Date(shift.end);
  if(end>start) overlap+=(end-start)/3600000;
 }
 return overlap;
}
function calculate(shifts,periodStart,periodEnd) {
 let hours=0,sundayHours=0,holidayHours=0,eveningHours=0,holidayEveningHours=0;
 for(const shift of shifts) {
  const day=shift.datum instanceof Date?shift.datum:new Date(shift.datum);
  const start=new Date(shift.start),end=new Date(shift.end);
  if(day<periodStart||day>periodEnd||!(end>start)) continue;
  const duration=(end-start)/3600000;
  hours+=duration;
  if(day.getDay()===0) sundayHours+=duration;
  if(shift.unnepnap===true) holidayHours+=duration;
  const eveningStart=new Date(day.getFullYear(),day.getMonth(),day.getDate(),18);
  const eveningEnd=new Date(day.getFullYear(),day.getMonth(),day.getDate()+1,0);
  const eveningOverlap=Math.max(0,Math.min(end,eveningEnd)-Math.max(start,eveningStart))/3600000;
  if(shift.unnepnap===true) holidayEveningHours+=eveningOverlap;
  else eveningHours+=eveningOverlap;
 }
 const premiumHours=sundayHours+holidayHours-shiftOverlapHours(shifts,periodStart,periodEnd);
 const gross=hours*RATES.hourly+premiumHours*RATES.sundayExtra+eveningHours*RATES.evening+holidayEveningHours*RATES.holidayEvening;
 const net=gross*(1-RATES.pension-RATES.unemployment-RATES.tax);
 return {kezdet:periodStart,veg:periodEnd,orak:hours,vasarnapiOrak:sundayHours,unnepnapiOrak:holidayHours,kiemeltNapiOrak:premiumHours,estiOrak:eveningHours,unnepnapiEstiOrak:holidayEveningHours,brutto:gross,netto:net};
}
const api=Object.freeze({RATES,payrollPeriod,calculate});
root.EniPayCalculator=api;
if(typeof module!=="undefined"&&module.exports) module.exports=api;
})(typeof window!=="undefined"?window:globalThis);
