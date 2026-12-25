
/* Start the shop. It runs entirely in the page: orders stay on this device and travel to the shop on LINE.
   The old demo connection (pages-sw.js) is switched off for returning visitors. */
(function(){
  'use strict';
  const BASE='/Little-House-Flower/',VERSION='shop-20261225-1';
  window.LHF_PAGES_APP=true;
  window.LHF_PUBLIC_PREVIEW=true;
  window.LHF_SHARE_CONTEXT={customerURL:BASE,studioURL:'/little-house-flower-studio/'};
  if('serviceWorker'in navigator)navigator.serviceWorker.getRegistrations().then(list=>list.forEach(r=>{
    if((r.active||r.waiting||r.installing)?.scriptURL===new URL(BASE+'pages-sw.js',location.origin).href)r.unregister();
  })).catch(()=>{});
  const script=document.createElement('script');
  script.src=BASE+'storefront.js?v='+VERSION;
  script.onerror=()=>{
    document.documentElement.classList.remove('lhf-opening');
    const target=document.getElementById('main');if(!target)return;
    const message=document.createElement('p');message.setAttribute('role','alert');message.style.padding='24px';
    message.textContent='โหลดหน้าเว็บไม่สำเร็จ กรุณารีเฟรชแล้วลองอีกครั้ง · The page could not load. Please refresh and try again.';target.append(message);
  };
  const start=()=>document.head.append(script);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
