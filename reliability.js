(function(){
  'use strict';
  const KEY='rayy_assistant_v8';
  const $=id=>document.getElementById(id);
  const toast=message=>{const el=$('toast');if(el){el.textContent=message;el.style.display='block';setTimeout(()=>el.style.display='none',2600)}};
  function currentData(){try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch{return null}}
  function validData(d){return !!d&&typeof d==='object'&&!Array.isArray(d)&&['reminders','events','core','goals','history'].every(k=>Array.isArray(d[k]))&&d.settings&&typeof d.settings==='object'}
  function downloadBackup(){
    const data=currentData();if(!validData(data))return toast('Could not create backup: saved data is not valid.');
    const payload={format:'rayy-backup',version:1,createdAt:new Date().toISOString(),data};
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download='rayy-backup-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
    toast('Backup downloaded.');
  }
  function addBackupControls(){
    const sheet=$('settingsModal')?.querySelector('.sheet');if(!sheet||$('rayyBackupBox'))return;
    const box=document.createElement('section');box.id='rayyBackupBox';box.className='authBox';
    box.innerHTML='<h3>Data backup & restore</h3><p>Download a copy of your Rayy data. Before restoring a file, Rayy will download a backup of the data currently on this device.</p><div class="authActions"><button type="button" id="rayyExportBackup">Download backup</button><button type="button" class="secondaryAuth" id="rayyImportBackup">Restore backup</button></div><input id="rayyBackupFile" type="file" accept="application/json,.json" hidden><div class="authStatus" id="rayyBackupStatus">Keep a backup somewhere safe.</div>';
    const save=$('saveSettings');if(save)sheet.insertBefore(box,save);else sheet.appendChild(box);
    $('rayyExportBackup').onclick=downloadBackup;
    $('rayyImportBackup').onclick=()=>$('rayyBackupFile').click();
    $('rayyBackupFile').onchange=async event=>{
      const file=event.target.files?.[0];if(!file)return;
      try{
        const parsed=JSON.parse(await file.text()),incoming=parsed?.format==='rayy-backup'?parsed.data:parsed;
        if(!validData(incoming))throw new Error('This file does not look like a complete Rayy backup.');
        if(!confirm('Restore this backup? Rayy will first download a backup of the data currently on this device.'))return;
        downloadBackup();
        localStorage.setItem(KEY,JSON.stringify(incoming));
        const status=$('rayyBackupStatus');if(status)status.textContent='Backup restored. Reloading Rayy…';
        setTimeout(()=>location.reload(),500);
      }catch(error){const status=$('rayyBackupStatus');if(status)status.textContent=error.message||'Could not restore this file.'}
      finally{event.target.value=''}
    };
  }
  const settings=$('settingsBtn');settings?.addEventListener('click',()=>setTimeout(addBackupControls,60));
  addBackupControls();
  window.addEventListener('storage',event=>{if(event.key===KEY&&event.newValue){/* Cross-tab changes are handled by the app's sync layer. */}});
})();