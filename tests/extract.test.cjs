'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {analyze}=require('../src/extract.js');
function read(text,filename='') {
  return analyze(text,{now:new Date(2026,11,18,13,30),filename});
}
function check(text,expected) {
  const actual=read(text);
  for(const [key,value] of Object.entries(expected))assert.deepEqual(actual[key],value,key+' in '+text);
}
test('event promotion extracts specific title, next date, start time, venue and explicit link',()=>{
  check('Explore\nSunset Sessions\nLive music festival\nSat, 12 Jan | 7:30 PM\nVenue: Central Park, Delhi\nBook tickets\nhttps://example.org/tickets.',
    {category:'events',title:'Sunset Sessions',date:'2027-01-12',time:'19:30',location:'Central Park, Delhi',url:'https://example.org/tickets'});
  check('Echoes Music Festival\n21 Dec 2026 19:00\nStadium, New Delhi\nGates open at 5 PM.',
    {category:'events',date:'2026-12-21',time:'19:00',title:'Echoes Music Festival'});
});
test('flight metadata, gate times and booking date are disambiguated',()=>{
  check('Boarding pass\nSkyline\n6E 1233\nDEL → BOM\nBooking date: 05/05/2025\nFlight Date: 2027-08-19\nDeparture 09:15\nArrival 11:50\nGate 17\nSeat 23B',
    {category:'travel',title:'6E 1233 · DEL → BOM',location:'DEL → BOM',date:'2027-08-19',time:'09:15'});
  check('Boarding Pass\nDEL BOM\nDeparture 18/12/2026 at 6:35 PM',{category:'travel',location:'DEL → BOM',time:'18:35'});
  check('Himachal weekend trip\nMeet at the bus stand at 6 am',{category:'travel',time:'06:00'});
});
test('prefer selling price to MRP, EMI or discounts',()=>{
  check('Sony WH-1000XM5\nRs. 24,990\nMRP: Rs. 29,990\nAdd to cart\n₹1,000 off',
    {category:'shopping',title:'Sony WH-1000XM5',amount:24990,currency:'INR'});
  check('Product Name: Backpack\nMRP: Rs. 1,299.00\nSale Price: Rs. 999.00\nBuy now',
    {category:'shopping',title:'Backpack',amount:999,currency:'INR'});
  check('Bluetooth earbuds\nAdd to bag\n$49.95',{amount:49.95,currency:'USD'});
});
test('receipts use a past year, Indian grouping and the merchant',()=>{
  check('Payment successful\n₹1,24,500.50\nPaid to\nBlue Tokai Coffee\nUPI ID: demo@sandbox\n27 Dec 10:30 am',
    {category:'receipts',title:'Blue Tokai Coffee',amount:124500.5,currency:'INR',date:'2025-12-27',time:'10:30'});
  check('Paid ₹2,500 to Rahul Singh on 1 Jan 2026',{amount:2500,category:'receipts',title:'Rahul Singh'});
  check('Fresh Basket\nTax invoice\nSubtotal ₹1,000\nTax ₹50\nGrand total ₹1,050',{amount:1050,title:'Fresh Basket'});
  assert.notEqual(read('Payment failed\n₹650\nGoogle Pay\nUPI ID 123').category,'receipts');
});
test('classroom assignments prioritize the due date and handle next weekday and 12-hour notation',()=>{
  check('12:40\nMachine Learning Assignment\nPosted 1 Dec 2026\nDue tomorrow at 11:59 PM',
    {category:'tasks',title:'Machine Learning Assignment',date:'2026-12-19',time:'23:59'});
  check('TASK - prepare slides\nDue by next Friday 3pm',{date:'2026-12-25',time:'15:00'});
  check('Assignment: Linear Algebra\nDue date: 01/02/2027\nBy 12 AM',{date:'2027-02-01',time:'00:00'});
  check('Task: Write summary\nDue Jan 3, 2027 at 12 PM',{date:'2027-01-03',time:'12:00'});
  check('Assignment due 31 February 2027',{date:''});
});
test('venue recommendation and job application',()=>{
  check('Google Maps\nAroma Café\n4.6 ★ (1,234)\n21, MG Road, Bengaluru\nDirections',
    {category:'places',title:'Aroma Café',location:'21, MG Road, Bengaluru',amount:null});
  check('Orbit Labs\nProduct Designer Intern\nNew Delhi · Hybrid\nApply now\nDeadline 14 Jan 2027\nhttps://example.org/jobs/1',
    {category:'jobs',title:'Product Designer Intern',location:'New Delhi',date:'2027-01-14',url:'https://example.org/jobs/1'});
});
test('Hindi dates and prices support Devanagari numerals',()=>{
  check('संगीत समारोह\nकल शाम ७ बजे\nस्थान: दिल्ली स्टेडियम',{category:'events',time:'19:00',date:'2026-12-19',location:'दिल्ली स्टेडियम'});
  check('भुगतान सफल\n₹ १,२५०\nमोहन\n१८ नवंबर २०२६',{category:'receipts',amount:1250,date:'2026-11-18',title:'मोहन'});
});
test('decorative OCR fragments, duplicated date lines and unclear rupee symbols',()=>{
  check('Ab ] %\nxa\n4\nLive music festival\n21DEC 2026 / NEW DELHI\nEchoes Music Festival\n21 Dec 2026\n19:00\nMain Stadium, Delhi\nGates open at 5 PM.',
    {category:'events',title:'Echoes Music Festival',date:'2026-12-21',time:'19:00'});
  check('Sony WH-1000XM5\n24,990\nWireless noise-cancelling headphones in silver',
    {category:'shopping',title:'Sony WH-1000XM5',amount:24990,currency:'',confidence:'low'});
  const suspect=read('Payment successful\n$1,250\nPaid to Aarav\nUPI payment successful');
  assert.equal(suspect.confidence,'low');
  assert.match(suspect.evidence,/currency/);
});
test('unknown content, unrecognized digits, unsafe or missing links never invent actionable fields',()=>{
  check('Reading list\nDesign of everyday things',{category:'notes',confidence:'low',date:'',time:'',url:'',amount:null});
  check('Payment Successful\n₹1,2O0\nPaid to Vikram',{amount:null,confidence:'low'});
  check('Payment Successful\n₹2,5OO',{amount:null,confidence:'low'});
  for (const raw of ['javascript:alert(1)','https://a:b@example.org','example.org','https://localhost/test','file:///demo.png','https:///example.org','http://example.org/%0d']) {
    assert.equal(read(raw).url,'');
  }
  assert.equal(read('', 'summer-trip.png').title,'summer trip');
  assert.equal(read('','screenshot_12.png').title,'Untitled screenshot');
  assert.equal(read('a'.repeat(50000)).title.length<=72,true);
});
