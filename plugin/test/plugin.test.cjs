const {test}=require('node:test');const assert=require('node:assert');
const p=require('../src/plugin/index.js');
test('parseFreeride',()=>{assert.deepStrictEqual(p.parseFreeride('Liftar (9/10) Nedfarter (14/23)'),{liftsOpen:9,liftsTotal:10,runsOpen:14,runsTotal:23,depthCm:null,newSnowCm:null});});
test('properties',()=>{const x=p.propertiesOf(p.RESORTS.bjursas,{liftsOpen:9,liftsTotal:10,runsOpen:14,runsTotal:23,depthCm:null,newSnowCm:null},{current:{temperature_2m:-3.4,wind_speed_10m:18},daily:{snowfall_sum:[2,3,1]}});
assert.strictEqual(x.lifts.shortText.text,'9/10');assert.strictEqual(x.temp.shortText.text,'-3°');assert.strictEqual(x.snow_3d.shortText.text,'6 cm');});
test('depth',()=>{const x=p.parseFreeride('Liftar (11/15) Snödjup nedfart Nysnö 24H 31 dec 2026 5 cm 70 cm 5 cm');assert.strictEqual(x.depthCm,70);assert.strictEqual(x.newSnowCm,5);});
