const test=require("node:test");
const assert=require("node:assert/strict");
const {RATES,payrollPeriod,calculate}=require("../eni-pay-calculator");
function shift(date,from,to){
 const [y,m,d]=date.split("-").map(Number),[sh,sm]=from.split(":").map(Number),[eh,em]=to.split(":").map(Number);
 const start=new Date(y,m-1,d,sh,sm),end=new Date(y,m-1,d,eh,em);
 if(end<=start) end.setDate(end.getDate()+1);
 return {datum:new Date(y,m-1,d),start,end};
}
function close(a,b){assert.ok(Math.abs(a-b)<0.001,`${a} != ${b}`);}
const start=new Date(2026,9,20),end=new Date(2026,10,19);
test("20th payroll boundary rolls correctly",()=>{
 let p=payrollPeriod(new Date(2026,10,19)); assert.equal(p.start.getTime(),start.getTime()); assert.equal(p.end.getTime(),end.getTime());
 p=payrollPeriod(new Date(2026,10,20)); assert.equal(p.start.getTime(),new Date(2026,10,20).getTime()); assert.equal(p.end.getTime(),new Date(2026,11,19).getTime());
 p=payrollPeriod(new Date(2027,0,5)); assert.equal(p.start.getTime(),new Date(2026,11,20).getTime()); assert.equal(p.end.getTime(),new Date(2027,0,19).getTime());
});
test("weekday base hours only",()=>{const r=calculate([shift("2026-10-21","08:00","16:00")],start,end);close(r.orak,8);close(r.vasarnapiOrak,0);close(r.estiOrak,0);close(r.brutto,8*RATES.hourly);close(r.netto,r.brutto*(1-.073-.0089-.055));});
test("Sunday gets an extra base hourly rate",()=>{const r=calculate([shift("2026-10-25","08:00","16:00")],start,end);close(r.orak,8);close(r.vasarnapiOrak,8);close(r.brutto,8*(RATES.hourly+RATES.sundayExtra));});
test("evening premium only overlaps 18:00-midnight",()=>{const r=calculate([shift("2026-10-21","16:30","20:30")],start,end);close(r.orak,4);close(r.estiOrak,2.5);close(r.brutto,4*RATES.hourly+2.5*RATES.evening);});
test("Sunday and evening premiums stack",()=>{const r=calculate([shift("2026-10-25","16:30","20:30")],start,end);close(r.orak,4);close(r.vasarnapiOrak,4);close(r.estiOrak,2.5);close(r.brutto,4*RATES.hourly+4*RATES.sundayExtra+2.5*RATES.evening);});
test("period start and end included, adjacent dates excluded",()=>{const r=calculate([shift("2026-10-19","08:00","16:00"),shift("2026-10-20","08:00","16:00"),shift("2026-11-19","08:00","16:00"),shift("2026-11-20","08:00","16:00")],start,end);close(r.orak,16);});
test("empty schedule returns zero",()=>{const r=calculate([],start,end);close(r.orak,0);close(r.brutto,0);close(r.netto,0);});

test("public holiday gets the same extra base hourly rate",()=>{const r=calculate([{...shift("2026-10-21","08:00","16:00"),unnepnap:true}],start,end);close(r.orak,8);close(r.unnepnapiOrak,8);close(r.kiemeltNapiOrak,8);close(r.brutto,8*(RATES.hourly+RATES.sundayExtra));});
test("Sunday public holiday premium is not counted twice",()=>{const r=calculate([{...shift("2026-10-25","08:00","16:00"),unnepnap:true}],start,end);close(r.vasarnapiOrak,8);close(r.unnepnapiOrak,8);close(r.kiemeltNapiOrak,8);close(r.brutto,8*(RATES.hourly+RATES.sundayExtra));});
test("weekday public holiday and evening premium stack",()=>{const r=calculate([{...shift("2026-10-21","16:30","20:30"),unnepnap:true}],start,end);close(r.kiemeltNapiOrak,4);close(r.unnepnapiEstiOrak,2.5);close(r.estiOrak,0);close(r.brutto,4*(RATES.hourly+RATES.sundayExtra)+2.5*RATES.holidayEvening);});


test("Finnish fixed public holidays are detected",()=>{
 for(const date of ["2026-01-01","2026-01-06","2026-05-01","2026-12-06","2026-12-25","2026-12-26"]) {
  const [y,m,d]=date.split("-").map(Number);
  assert.equal(require("../eni-pay-calculator").isFinnishHoliday(new Date(y,m-1,d)),true,date);
 }
});
test("Finnish movable holidays are detected for 2026",()=>{
 for(const date of ["2026-04-03","2026-04-05","2026-04-06","2026-05-14","2026-05-24","2026-06-20","2026-10-31"]) {
  const [y,m,d]=date.split("-").map(Number);
  assert.equal(require("../eni-pay-calculator").isFinnishHoliday(new Date(y,m-1,d)),true,date);
 }
});
test("ordinary days and Finnish holiday eves are not assumed to be statutory holidays",()=>{
 for(const date of ["2026-02-14","2026-06-19","2026-12-24"]) {
  const [y,m,d]=date.split("-").map(Number);
  assert.equal(require("../eni-pay-calculator").isFinnishHoliday(new Date(y,m-1,d)),false,date);
 }
});
test("Finnish holiday calendar drives the public-holiday evening premium",()=>{
 const date=new Date(2026,3,3);
 const r=calculate([{datum:date,start:new Date(2026,3,3,16,30),end:new Date(2026,3,3,20,30),unnepnap:require("../eni-pay-calculator").isFinnishHoliday(date)}],new Date(2026,3,1),new Date(2026,3,30));
 close(r.kiemeltNapiOrak,4);close(r.unnepnapiEstiOrak,2.5);
 close(r.brutto,4*(RATES.hourly+RATES.sundayExtra)+2.5*RATES.holidayEvening);
});
