'use strict';
const button=document.querySelector('#load'),hint=document.querySelector('#hint');
button.onclick=async()=>{
  button.disabled=true;
  try{
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
    const url=new URL(tab.url);
    const review=url.hash.startsWith('#/learn/content?')&&/^\d+$/.test(new URLSearchParams(url.hash.split('?')[1]).get('cid'));
    if(url.origin!=='https://www.icourse163.org'||url.pathname!=='/learn/GDQY-1207107812'||
      url.searchParams.get('tid')!=='1488322485'||!review&&!['#/learn/content','#/learn/testlist'].includes(url.hash.replace(/\/$/,''))){
      hint.textContent='请在指定学期的毛概课程中点击左侧「课件」或「测验与作业」，然后再次打开本扩展。';
      return;
    }
    await chrome.scripting.executeScript({target:{tabId:tab.id},files:['GDQY-MOOC-Client.user.js']});
    window.close();
  }catch{
    hint.textContent='无法加载。请确认你已在本课的课件目录中，并允许扩展在该标签页运行。';
  }finally{button.disabled=false}
};
