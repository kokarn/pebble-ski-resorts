// Ski Resorts: metrics for a chosen Swedish resort.
// Lifts/runs/snow depth: Freeride.se snow report (source SLAO), HTML parsed.
// Temp/wind/snowfall forecast: Open-Meteo (no key).
var STORE_KEY='ski-resorts.resort', CACHE_KEY='ski-resorts.cache';
var REFRESH_MS=60*60*1000, SOURCES=['ski/resort'];
var RESORTS={
 kungsberget:{name:'Kungsberget',slug:'kungsberget',lat:60.76,lon:16.82},
 bjursas:{name:'Bjursås',slug:'bjursas',lat:60.74,lon:15.72},
 romme:{name:'Romme Alpin',slug:'romme-alpin',lat:60.37,lon:15.28},
 salen:{name:'Sälen',slug:'salen',lat:61.16,lon:13.26},
 are:{name:'Åre',slug:'are',lat:63.40,lon:13.08},
 idre:{name:'Idre Fjäll',slug:'idre-fjall',lat:61.86,lon:12.72},
 klappen:{name:'Kläppen',slug:'klappen',lat:61.06,lon:13.34}
};
function resort(){try{return RESORTS[localStorage.getItem(STORE_KEY)]||RESORTS.kungsberget;}catch(e){return RESORTS.kungsberget;}}
// Pure parsers, exported for tests.
function parseFreeride(html){
 if(!html)return null;
 var lifts=html.match(/Liftar \((\d+)\/(\d+)\)/), runs=html.match(/Nedfarter \((\d+)\/(\d+)\)/);
 if(!lifts&&!runs)return null;
 var depth=html.match(/Snödjup nedfart[\s\S]{0,400}?\d+ (?:jan|feb|mar|apr|maj|jun|jul|aug|sep|okt|nov|dec) \d{4}[^0-9]*(\d+)\s*(?:<[^>]+>\s*)?cm[\s\S]{0,80}?(\d+)\s*(?:<[^>]+>\s*)?cm[\s\S]{0,80}?(\d+)\s*(?:<[^>]+>\s*)?cm/);
 return {liftsOpen:lifts?+lifts[1]:null,liftsTotal:lifts?+lifts[2]:null,
         runsOpen:runs?+runs[1]:null,runsTotal:runs?+runs[2]:null,
         depthCm:depth?+depth[2]:null,newSnowCm:depth?+depth[3]:null};
}
function propertiesOf(r,report,wx){
 var lifts=report&&report.liftsOpen!=null?report.liftsOpen+'/'+report.liftsTotal:'--';
 var runs=report&&report.runsOpen!=null?report.runsOpen+'/'+report.runsTotal:'--';
 var temp=wx&&wx.current?Math.round(wx.current.temperature_2m)+'°':'--°';
 var wind=wx&&wx.current?Math.round(wx.current.wind_speed_10m/3.6)+' m/s':'--';
 var snowNext=wx&&wx.daily&&wx.daily.snowfall_sum?wx.daily.snowfall_sum.slice(0,3).reduce(function(a,b){return a+(b||0);},0):null;
 var props={
  name:{shortText:{text:r.name}},
  lifts:{shortText:{text:lifts},longText:{text:r.name+' lifts open: '+lifts}},
  runs:{shortText:{text:runs},longText:{text:r.name+' runs open: '+runs}},
  temp:{shortText:{text:temp},longText:{text:r.name+' temperature: '+temp}},
  wind:{shortText:{text:wind},longText:{text:r.name+' wind: '+wind}},
  summary:{shortText:{text:r.name+' '+lifts+' lifts '+temp+(report&&report.depthCm!=null?' '+report.depthCm+'cm':'')},
           longText:{text:r.name+': lifts '+lifts+', runs '+runs+', '+temp+', wind '+wind}}
 };
 if(report&&report.depthCm!=null)props.depth={shortText:{text:report.depthCm+' cm'},longText:{text:r.name+' piste snow depth: '+report.depthCm+' cm'},numericValue:{value:report.depthCm,unit:'cm',min:0,max:200}};
 if(report&&report.newSnowCm!=null)props.new_snow={shortText:{text:report.newSnowCm+' cm'},longText:{text:r.name+' new snow 24h: '+report.newSnowCm+' cm'},numericValue:{value:report.newSnowCm,unit:'cm',min:0,max:50}};
 if(report&&report.liftsTotal)props.lifts.numericValue={value:report.liftsOpen,unit:'',min:0,max:report.liftsTotal};
 if(snowNext!=null)props.snow_3d={shortText:{text:Math.round(snowNext)+' cm'},longText:{text:'Forecast snowfall next 3 days: '+Math.round(snowNext)+' cm'},numericValue:{value:Math.round(snowNext),unit:'cm',min:0,max:50}};
 return props;
}
async function fetchAll(r){
 var report=null,wx=null;
 try{var res=await fetch('https://www.freeride.se/snodjup/'+r.slug+'/');if(res.ok)report=parseFreeride(await res.text());}catch(e){}
 try{var w=await fetch('https://api.open-meteo.com/v1/forecast?latitude='+r.lat+'&longitude='+r.lon+'&current=temperature_2m,wind_speed_10m,snowfall&daily=snowfall_sum&forecast_days=3&timezone=GMT');if(w.ok)wx=await w.json();}catch(e){}
 if(!report&&!wx){try{var c=JSON.parse(localStorage.getItem(CACHE_KEY));if(c&&c.resort&&c.resort.slug===r.slug)return c;}catch(e){}throw new Error('No ski data available');}
 var out={resort:r,report:report,wx:wx,fetchedAt:Date.now()};
 try{localStorage.setItem(CACHE_KEY,JSON.stringify(out));}catch(e){}
 return out;
}
if(typeof Pebble!=='undefined'&&Pebble.registerSourceHandler){
 Pebble.registerSourceHandler(async function(request,respond){
  if(request.category!=='ski'||request.item!=='resort'){respond.error('PLUGIN_UNAVAILABLE');return;}
  try{var d=await fetchAll(resort());
   respond.data({validUntilMs:Date.now()+REFRESH_MS,instances:[{instanceId:'resort',properties:propertiesOf(d.resort,d.report,d.wx)}]});
  }catch(e){respond.error('PLUGIN_UNAVAILABLE',String(e&&e.message||e));}
 });
 Pebble.registerConfigHandler(async function(message,respond){
  if(message&&message.type==='get'){var cur=null;try{var d=await fetchAll(resort());cur=propertiesOf(d.resort,d.report,d.wx).summary.longText.text;}catch(e){}respond({current:cur,resort:Object.keys(RESORTS).find(function(k){return RESORTS[k]===resort();}),resorts:Object.keys(RESORTS).map(function(k){return{id:k,name:RESORTS[k].name};})});return;}
  if(message&&message.type==='set'&&RESORTS[message.resort]){
   try{localStorage.setItem(STORE_KEY,message.resort);}catch(e){}
   Pebble.refreshSources(SOURCES);respond({resort:message.resort});return;}
  respond({error:'unknown message'});
 });
}
if(typeof module!=='undefined'&&module.exports)module.exports={parseFreeride:parseFreeride,propertiesOf:propertiesOf,RESORTS:RESORTS};
