(function(){
  'use strict';
  const KEY='rayy_assistant_v8';
  const $=id=>document.getElementById(id);
  const toast=message=>{const el=$('toast');if(el){el.textContent=message;el.style.display='block';setTimeout(()=>el.style.display='none',2600)}};
  function currentData(){try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch{return null}}
  function validData(d){return !!d&&typeof d==='object'&&!Array.isArray(d)&&['reminders','events','core','goals','history'].every(k=>Array.isArray(d[k]))&&d.settings&&typeof d.settings==='object'}
  function saveDownload(data,name){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)}
  function backupPayload(data){return {format:'rayy-backup',version:1,createdAt:new Date().toISOString(),data}}
  function downloadBackup(){const data=currentData();if(!validData(data))return toast('Could not create backup: saved data is not valid.');saveDownload(backupPayload(data),'rayy-backup-'+new Date().toISOString().slice(0,10)+'.json');toast('Backup downloaded.')}
  function conflictEntries(){return Object.keys(localStorage).filter(k=>k.startsWith('rayy_sync_conflict_')).sort().reverse().map(key=>{try{return {key,value:JSON.parse(localStorage.getItem(key)||'null')}}catch{return {key,value:null}}})}
  function restoreData(data,label){if(!validData(data))return toast('This saved copy is incomplete or invalid.');const current=currentData();if(validData(current))saveDownload(backupPayload(current),'rayy-before-restore-'+new Date().toISOString().slice(0,10)+'.json');localStorage.setItem(KEY,JSON.stringify(data));toast(label+' restored. Reloading Rayy…');setTimeout(()=>location.reload(),600)}
  function renderConflicts(){
    const list=$('rayyConflictList');if(!list)return;const entries=conflictEntries();
    if(!entries.length){list.innerHTML='<p class="authStatus">No saved sync conflicts on this device.</p>';return;}
    list.innerHTML='';
    entries.forEach((entry,index)=>{
      const wrap=document.createElement('div');wrap.style.cssText='border:1px solid #28445f;border-radius:10px;padding:10px;margin-top:8px';
      const title=document.createElement('strong');title.textContent='Saved conflict copy '+(index+1);wrap.appendChild(title);
      const info=document.createElement('p');info.className='authStatus';info.textContent='Saved '+(entry.value?.receivedAt||entry.value?.detectedAt||'date unavailable')+'.';wrap.appendChild(info);
      const actions=document.createElement('div');actions.className='authActions';
      const local=entry.value?.local,cloud=entry.value?.cloud;
      if(validData(local)){const exportLocal=document.createElement('button');exportLocal.className='secondaryAuth';exportLocal.textContent='Download local copy';exportLocal.onclick=()=>saveDownload(backupPayload(local),'rayy-conflict-local-'+Date.now()+'.json');actions.appendChild(exportLocal);const restoreLocal=document.createElement('button');restoreLocal.className='secondaryAuth';restoreLocal.textContent='Restore local copy';restoreLocal.onclick=()=>{if(confirm('Restore this saved local copy? Rayy will download your current data first.'))restoreData(local,'Local copy')};actions.appendChild(restoreLocal)}
      if(validData(cloud)){const exportCloud=document.createElement('button');exportCloud.className='secondaryAuth';exportCloud.textContent='Download cloud copy';exportCloud.onclick=()=>saveDownload(backupPayload(cloud),'rayy-conflict-cloud-'+Date.now()+'.json');actions.appendChild(exportCloud);const restoreCloud=document.createElement('button');restoreCloud.className='secondaryAuth';restoreCloud.textContent='Restore cloud copy';restoreCloud.onclick=()=>{if(confirm('Restore this saved cloud copy? Rayy will download your current data first.'))restoreData(cloud,'Cloud copy')};actions.appendChild(restoreCloud)}
      if(!validData(local)&&!validData(cloud)){const note=document.createElement('p');note.className='authStatus';note.textContent='This record has a local snapshot and cloud timestamp only; it does not contain a restorable cloud copy.';wrap.appendChild(note);if(validData(local)){/* local actions are added above when available */}}
      actions.appendChild(document.createElement('span'));wrap.appendChild(actions);list.appendChild(wrap);
    });
  }
  function addBackupControls(){
    const sheet=$('settingsModal')?.querySelector('.sheet');if(!sheet||$('rayyBackupBox'))return;
    const box=document.createElement('section');box.id='rayyBackupBox';box.className='authBox';
    box.innerHTML='<h3>Data backup & restore</h3><p>Download a copy of your Rayy data. Before restoring a file, Rayy will download a backup of the data currently on this device.</p><div class="authActions"><button type="button" id="rayyExportBackup">Download backup</button><button type="button" class="secondaryAuth" id="rayyImportBackup">Restore backup</button></div><input id="rayyBackupFile" type="file" accept="application/json,.json" hidden><div class="authStatus" id="rayyBackupStatus">Keep a backup somewhere safe.</div><div class="divider"></div><h3>Saved sync copies</h3><p>If Rayy detected edits from two devices, it keeps separate copies here instead of silently replacing one. Download or restore the version you need.</p><div id="rayyConflictList"></div>';
    const save=$('saveSettings');if(save)sheet.insertBefore(box,save);else sheet.appendChild(box);
    $('rayyExportBackup').onclick=downloadBackup;$('rayyImportBackup').onclick=()=>$('rayyBackupFile').click();
    $('rayyBackupFile').onchange=async event=>{
      const file=event.target.files?.[0];if(!file)return;
      try{const parsed=JSON.parse(await file.text()),incoming=parsed?.format==='rayy-backup'?parsed.data:parsed;if(!validData(incoming))throw new Error('This file does not look like a complete Rayy backup.');if(!confirm('Restore this backup? Rayy will first download a backup of the data currently on this device.'))return;restoreData(incoming,'Backup')}
      catch(error){const status=$('rayyBackupStatus');if(status)status.textContent=error.message||'Could not restore this file.'}
      finally{event.target.value=''}
    };
    renderConflicts();
  }
  const settings=$('settingsBtn');settings?.addEventListener('click',()=>setTimeout(addBackupControls,60));
  addBackupControls();
  window.addEventListener('storage',event=>{if(event.key?.startsWith('rayy_sync_conflict_'))renderConflicts()});
})();