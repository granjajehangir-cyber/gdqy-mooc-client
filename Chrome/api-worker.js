'use strict';
// The course page cannot choose a target host, verb, arbitrary headers or URL.
  const routes=new Map([
    ['glm-4.7-flash','glm'],['glm-4.6v-flash','glm'],
    ['agnes-3.0-flash','agnes'],
    ['qwen/qwen3.8-27b','groq'],['openai/gpt-oss-120b','groq'],['openai/gpt-oss-20b','groq']
  ]);
  const endpoints={
    glm:'https://open.bigmodel.cn/api/paas/v4/chat/completions',
    agnes:'https://apihub.agnes-ai.com/v1/chat/completions',
    groq:'https://api.groq.com/openai/v1/chat/completions'
  };
  function completion(model,content){
    const body={model,messages:[{role:'user',content}],stream:false};
    if(routes.get(model)==='groq')body.max_completion_tokens=4096;
    else body.max_tokens=4096;
    return body;
  }
function isCourse(sender){
  if(sender.id!==chrome.runtime.id||sender.frameId!==0||!sender.tab)return false;
  try{
    const u=new URL(sender.url);
    return u.origin==='https://www.icourse163.org'&&u.pathname==='/learn/GDQY-1207107812'&&u.searchParams.get('tid')==='1488322485';
  }catch{return false}
}
chrome.runtime.onConnect.addListener(port=>{
  if(port.name!=='gdqy-client-v1'||!isCourse(port.sender)){port.disconnect();return}
  const controller=new AbortController();
  let running=false;
  port.onDisconnect.addListener(()=>controller.abort());
  port.onMessage.addListener(async msg=>{
    if(running)return;
    running=true;
    const {op,body,key}=msg||{};
    const reply=data=>{try{port.postMessage(data)}catch{/* the course tab was closed */}};
    const timer=setTimeout(()=>controller.abort(),90000);
    try{
      if(op==='direct'){
        const content=body?.messages?.[0]?.content;
        if(typeof key!=='string'||!/^[A-Za-z0-9._~+\/=-]{12,512}$/.test(key)||
           !routes.has(body?.model)||routes.get(body.model)!==msg.site||
           typeof content!=='string'||!content||content.length>30000)throw Error();
        const response=await fetch(endpoints[routes.get(body.model)],{
          method:'POST',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',
          redirect:'error',signal:controller.signal,
          headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},
          body:JSON.stringify(completion(body.model,content))
        });
        reply({status:response.status,data:response.status===200?await response.json():null});return;
      }
      throw Error('Unsupported operation');
    }catch{reply({status:op==='direct'&&controller.signal.aborted?408:0})}finally{clearTimeout(timer)}
  });
});
