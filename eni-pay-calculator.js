(function (root) {
"use strict";
const RATES = Object.freeze({ hourly:12.73, sundayExtra:12.73, evening:1.30, holidayEvening:2.60, pension:0.073, unemployment:0.0089, tax:0.055 });

function payrollPeriod(now) {
 const start = now.getDate() >= 20 ? new Date(now.getFullYear(),now.getMonth(),20) : new Date(now.getFullYear(),now.getMonth()-1,20);
 return {start,end:new Date(start.getFullYear(),start.getMonth()+1,19)};
}

function easterSunday(year) {
 const a=year%19,b=Math.floor(year/100),c=year%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3);
 const h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451);
 const month=Math.floor((h+l-7*m+114)/31),day=((h+l-7*m+114)%31)+1;
 return new Date(year,month-1,day);
}

function isFinnishHoliday(value) {
 const date=value instanceof Date?value:new Date(value);
 if(Number.isNaN(date.getTime())) return false;
 const year=date.getFullYear(),month=date.getMonth(),day=date.getDate();
 const key=(month+1)+"-"+day;
 const fixed=["1-1","1-6","5-1","12-6","12-25","12-26"];
 if(fixed.includes(key)) return true;

 const easter=easterSunday(year);
 const movable=[-2,0,1,39,49].map(offset=>new Date(year,easter.getMonth(),easter.getDate()+offset));
 if(movable.some(d=>d.getMonth()===month&&d.getDate()===day)) return true;

 // Midsummer Day: Saturday between 20 and 26 June.
 const midsummerDay=new Date(year,5,20);
 while(midsummerDay.getDay()!==6) midsummerDay.setDate(midsummerDay.getDate()+1);
 // All Saints' Day: Saturday between 31 October and 6 November.
 const allSaints=new Date(year,9,31);
 while(allSaints.getDay()!==6) allSaints.setDate(allSaints.getDate()+1);
 return (date.getTime()>=new Date(year,5,20).getTime() && date.getTime()<=new Date(year,5,26,23,59,59,999).getTime() && date.getTime()===new Date(year,5,midsummerDay.getDate()).getTime())
  || (month===allSaints.getMonth()&&day===allSaints.getDate());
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
const api=Object.freeze({RATES,payrollPeriod,calculate,isFinnishHoliday,easterSunday});
root.EniPayCalculator=api;
if(typeof module!=="undefined"&&module.exports) module.exports=api;
})(typeof window!=="undefined"?window:globalThis);
