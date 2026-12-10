"use strict";
const jobs=new Map();let timer=null,running=false;
function arm(){if(running)return;if(timer)clearTimeout(timer);timer=null;if(!jobs.size)return;timer=setTimeout(run,Math.max(0,Math.min(...Array.from(jobs.values(),j=>j.at))-Date.now()));timer.unref();}
function schedule(key,at,fn){jobs.set(key,{at,fn});arm();}
function cancel(key){jobs.delete(key);arm();}
function run(){timer=null;running=true;try{const now=Date.now();for(const [key,j] of [...jobs])if(j.at<=now&&jobs.get(key)===j){jobs.delete(key);try{j.fn();}catch(e){if(process.env.BF_SCHEDULER_DEBUG)console.error(e);}}}finally{running=false;arm();}}
module.exports={schedule,cancel};
