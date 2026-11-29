/* Trainer capture picker and optional native Cue Chat UI.
 * The hosts own the configured private address and open the chat. The app
 * never reads or sends that address. Older native builds keep their own UI.
 */
(() => {
 'use strict';
 if(window.top!==window.self) return;
 if(window.cueChatEntryInstalled || !document.body) return;
 const mode=new URLSearchParams(location.search);
 if(mode.has('projector'))return;

 /* TRAINER_PICKER_SCRIPT */
(() => {
  'use strict';
  if (window.installCueTrainerPicker) return;
  const byId = id => document.getElementById(id), make = tag => document.createElement(tag);
  const actions = [
    ['layout','Open layout','Layout'],
    ['map','Shot Map','Shot Map'],
    ['video','Use a video frame','Video frame'],
    ['record','Start recording','Record shot']
  ];
  let picker, trigger, fan, choices, oldPicker, bar, style;
  let videoDialog;
  function click(id) { const target = byId(id); if (target && !target.disabled) target.click(); }

  function openRecorder() {
    const capture = byId('captureSection'), tools = byId('trainerClipTools'), record = byId('trainerClipArm');
    if (!capture || !tools || tools.hidden || !record) return;
    const sidebar = byId('phoneControls');
    if (document.body.classList.contains('phone-layout') && !document.body.classList.contains('phone-controls-open')) sidebar?.click();
    const section = capture.querySelector('.sectionToggle');
    if (!capture.classList.contains('open')) section?.click();
    const disclosure = record.closest('details');
    if (disclosure) disclosure.open = true;
    requestAnimationFrame(() => tools.scrollIntoView({block:'nearest'}));
  }

  function openVideo() {
    if (videoDialog?.open) return;
    const dialog = videoDialog = make('dialog');
    dialog.className = 'cue-frame-dialog';
    dialog.setAttribute('aria-label','Use a video frame');
    const title = make('h2'), file = make('input'), video = make('video'), status = make('p');
    const actions = make('div'), cancel = make('button'), use = make('button');
    actions.className = 'cue-frame-actions';
    title.textContent = 'Use a video frame';
    file.type = 'file';
    file.accept = 'video/*';
    file.setAttribute('aria-label','Choose video');
    video.controls = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.hidden = true;
    status.setAttribute('role','status');
    status.textContent = 'Choose a video, then pause on the frame you want to analyze.';
    cancel.type = use.type = 'button';
    cancel.textContent = 'Cancel';
    use.textContent = 'Analyze frame';
    use.disabled = true;
    let url;
    let capturing = false;
    const ready = () => Boolean(url && !video.seeking && video.readyState >= 2 && video.videoWidth > 0);
    const sync = () => { use.disabled = capturing || !ready(); };
    const clear = () => {
      if (!url) return;
      video.pause();
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(url);
      url = null;
    };
    for (const event of ['loadeddata','seeking','seeked','canplay']) video.addEventListener(event,sync);
    video.addEventListener('error',() => {
      use.disabled = true;
      status.textContent = 'This video could not be played. Choose another video, or import a screenshot from the Import menu.';
    });
    file.addEventListener('change',() => {
      const chosen = file.files?.[0];
      if (!chosen) return;
      clear();
      capturing = false;
      url = URL.createObjectURL(chosen);
      video.hidden = false;
      video.src = url;
      status.textContent = 'Pause or scrub to the frame you want, then tap Analyze frame.';
      sync();
    });
    cancel.addEventListener('click',() => dialog.close());
    dialog.addEventListener('close',() => { clear(); dialog.remove(); videoDialog = null; });
    use.addEventListener('click',() => {
      if (!ready() || capturing) return;
      video.pause();
      capturing = true;
      sync();
      const canvas = make('canvas'), source = url;
      const scale = Math.min(1,2048/Math.max(video.videoWidth,video.videoHeight));
      canvas.width = Math.max(1,Math.round(video.videoWidth*scale));
      canvas.height = Math.max(1,Math.round(video.videoHeight*scale));
      const failed = () => { capturing = false; sync(); status.textContent = 'Could not use that frame. Try a paused frame or import a screenshot from the Import menu.'; };
      try {
        canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height);
        canvas.toBlob(blob => {
          if (!dialog.open || url !== source) return;
          if (!blob) { failed(); return; }
          try {
            const target = byId('photoFileInput');
            if (!target) throw Error('No photo input');
            const transfer = new DataTransfer();
            transfer.items.add(new File([blob],'video-frame.png',{type:'image/png'}));
            target.files = transfer.files;
            dialog.close();
            click('analyzePhotoBtn');
            target.dispatchEvent(new Event('change',{bubbles:true}));
          } catch (_) { failed(); }
        },'image/png');
      } catch (_) { failed(); }
    });
    actions.append(cancel,use);
    dialog.append(title,file,video,status,actions);
    document.body.append(dialog);
    dialog.showModal();
    file.click();
  }

  function sync() {
    if (!picker || picker.parentNode !== bar) return;
    const old = oldPicker.querySelector(':scope > summary');
    if (!old) return;
    const r = old.getBoundingClientRect();
    if (!r.width) return;
    const mode = byId('table3DToggle')?.getBoundingClientRect();
    const size = r.width, radius = size + 6;
    const gap = Math.max(radius+4, mode ? r.left-mode.right : 0);
    const flexGap = parseFloat(getComputedStyle(bar).columnGap)||0;
    picker.style.marginInlineStart = Math.max(0,gap-flexGap)+'px';
    if (!picker.open) return;
    choices[0].disabled = !byId('quickLayoutRecall') || byId('quickLayoutRecall').disabled;
    choices[1].disabled = !window.BilliardsShotMap;
    choices[2].disabled = !byId('photoFileInput');
    choices[3].disabled = !byId('trainerClipTools') || byId('trainerClipTools').hidden;
    const nr = trigger.getBoundingClientRect();
    const minimum = r.right+4;
    const width = Math.min(2*radius+size,Math.max(size+8,innerWidth-minimum-4));
    const left = Math.max(minimum,Math.min(innerWidth-width-4,nr.left+nr.width/2-width/2));
    fan.style.left = left+'px';
    fan.style.top = Math.max(0,r.top-8)+'px';
    fan.style.width = width+'px';
    const radial = width >= size*3+8;
    const columns = width >= size*2+12 ? 2 : 1;
    fan.style.height = (radial ? radius+size+8 : size+10+Math.ceil(choices.length/columns)*(size+6)+10)+'px';
    const span = (width-size)/2;
    choices.forEach((option,i) => {
      const angle = Math.PI-i*Math.PI/3;
      const x = radial ? span+span*Math.cos(angle) : (width-columns*size-(columns-1)*6)/2+(i%columns)*(size+6);
      const y = radial ? 8+radius*Math.sin(angle) : size+10+Math.floor(i/columns)*(size+6);
      option.style.left = x+'px';
      option.style.top = y+'px';
      option.style.width = option.style.height = size+'px';
    });
  }

  window.installCueTrainerPicker = host => {
    const old = byId('workspace-picker');
    if (!host || !old || old.parentNode !== host) return;
    if (picker && old === oldPicker) {
      if (old.nextElementSibling !== picker) old.after(picker);
      sync();
      return;
    }
    if (picker) picker.remove();
    if (!style) {
      style = make('style');
      style.textContent = `
body:not(.trainer-workspace) #cue-trainer-picker,body.zen-mode #cue-trainer-picker,body.play-mode #cue-trainer-picker {display:none!important}
#workspaceTools #cue-trainer-picker {flex:none; position:relative}
#workspaceTools #cue-trainer-picker > summary {position:relative;z-index:3;display:grid;place-items:center;box-sizing:border-box;width:var(--top-circle,46px);height:var(--top-circle,46px);min-height:0;padding:0;border:1px solid #78929f;border-radius:50%;list-style:none;background:#1d2c36;color:#edf6fa;font:600 10px/1 system-ui}
#workspaceTools #cue-trainer-picker > summary::-webkit-details-marker,#workspaceTools #cue-trainer-picker > summary::after {display:none}
#workspaceTools #cue-trainer-picker[open] > summary {background:#2b4c61;border-color:#b3d8e9}
#cue-trainer-picker:not([open]) .cue-trainer-fan {display:none}
.cue-trainer-fan {position:fixed;z-index:1;border-radius:0 0 50% 50% / 0 0 78% 78%;background:#14212afa;pointer-events:none;box-shadow:inset 0 0 0 1px #688291,0 8px 24px #0008}
.cue-trainer-fan > button {position:absolute;box-sizing:border-box;border-radius:50%;border:1px solid #6b889b;padding:2px;background:#213b4d;color:#f3f9fc;font:600 10px/1.05 system-ui;pointer-events:auto;white-space:normal;cursor:pointer}
.cue-trainer-fan > button:hover {background:#345d74}
.cue-trainer-fan > button:disabled {opacity:.45;cursor:default}
#cue-trainer-picker :focus-visible,.cue-frame-dialog :focus-visible {outline:2px solid #b0e3ff;outline-offset:2px}
.cue-frame-dialog {width:min(620px,calc(100% - 28px));max-height:calc(100% - 24px);box-sizing:border-box;margin:auto;padding:16px;border:1px solid #78929f;border-radius:14px;background:#172a38;color:#edf6fa;overflow:auto;font:14px system-ui}
.cue-frame-dialog::backdrop {background:#001020a6}
.cue-frame-dialog h2 {margin:0 0 9px;font-size:18px}
.cue-frame-dialog input {max-width:100%}
.cue-frame-dialog video {display:block;width:100%;max-height:53dvh;background:#071521;margin-top:10px}
.cue-frame-dialog video[hidden] {display:none}
.cue-frame-dialog .cue-frame-actions {display:flex;gap:8px;justify-content:flex-end}
.cue-frame-actions button {min-height:40px;padding:8px 12px;border:1px solid #7b9eb4;border-radius:8px;background:#243b4a;color:#edf6fa}
.cue-frame-actions button:disabled {opacity:.5}
`;
      document.head.append(style);
    }
    bar = host; oldPicker = old;
    picker = make('details');
    picker.id = 'cue-trainer-picker';
    const own = picker;
    trigger = make('summary');
    trigger.setAttribute('aria-label','Send to Trainer');
    trigger.setAttribute('aria-expanded','false');
    trigger.setAttribute('aria-controls','cue-trainer-fan');
    trigger.title = 'Send to Trainer';
    trigger.innerHTML = '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v10h-5m-6 0H4zM12 10v10m-4-4 4 4 4-4"/></svg>';
    fan = make('div');
    fan.id = 'cue-trainer-fan';
    fan.className = 'cue-trainer-fan';
    fan.setAttribute('role','group');
    fan.setAttribute('aria-label','Send to Trainer tools');
    choices = actions.map(([key,label,short]) => {
      const button = make('button');
      button.type = 'button';
      button.textContent = short;
      button.setAttribute('aria-label',label);
      button.addEventListener('click',() => {
        own.open = false;
        if (key === 'layout') click('quickLayoutRecall');
        if (key === 'map') window.BilliardsShotMap?.open(trigger);
        if (key === 'video') openVideo();
        if (key === 'record') openRecorder();
      });
      fan.append(button);
      return button;
    });
    picker.append(trigger,fan);
    const oldTrigger = old.querySelector(':scope > summary');
    oldTrigger?.addEventListener('click',() => { if (!old.open) own.open = false; });
    old.addEventListener('toggle',() => { if (old.open) own.open = false; });
    trigger.addEventListener('click',() => { if (!own.open) old.open = false; });
    own.addEventListener('toggle',() => {
      trigger.setAttribute('aria-expanded',String(own.open));
      if (own.open) { old.open = false; sync(); }
    });
    document.addEventListener('pointerdown',event => {
      if (own.open && !own.contains(event.target)) own.open = false;
    },true);
    document.addEventListener('keydown',event => {
      if (event.key === 'Escape' && own.open) {
        event.preventDefault();
        own.open = false;
        trigger.focus();
      }
    },true);
    old.after(picker);
    sync();
  };
})();

 /* END_TRAINER_PICKER */
 if(window.BilliardsSharedCueChat && window.TrainerChasePreview){
 /* ENTRY_SCRIPT */
(() => {
  const bridge = window.TrainerChasePreview;
  if (!bridge || window.cueChatEntryInstalled || !document.body) return;
  window.cueChatEntryInstalled = true;
  const open = () => bridge.postMessage('open');
  const crest = '<span aria-hidden="true" data-cue-chat-mark style="display:inline-block;flex:none;width:27px;height:27px;background:url(data:image/webp;base64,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) -8px -4px/44px 44px no-repeat"></span>';
  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'cue-chat-launch';
  button.setAttribute('aria-label', 'Cue Chat');
  button.innerHTML = crest + '<span>Cue Chat</span>';
  const label = button.lastElementChild;
  button.style.cssText = 'position:fixed;z-index:68;display:inline-flex;align-items:center;justify-content:center;gap:6px;box-sizing:border-box;height:44px;padding:0 10px;min-width:44px;border:1px solid #658293;border-radius:14px;background:#152f3f;color:#eff7ff;font:600 13px system-ui;white-space:nowrap;cursor:pointer';
  button.style.display = 'none';
  button.addEventListener('click', () => {
    const lotus = document.getElementById('zenModeBtn');
    if (button.parentNode?.id === 'zenModeMenu' && lotus?.getAttribute('aria-expanded') === 'true') lotus.click();
    open();
  });
  const wordmark = document.createElement('div');
  wordmark.id = 'cue-chat-trainer-wordmark';
  wordmark.innerHTML = 'Billiards <span class="trainer-title-color">Trainer</span>';
  wordmark.style.cssText = 'display:none;position:fixed;z-index:68;pointer-events:none;white-space:nowrap;text-align:center;font:750 clamp(16px,2.75vw,29px)/44px system-ui;color:#fff';
  document.body.append(button);
  document.body.append(wordmark);

  const box = el => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return r.width && r.height && getComputedStyle(el).visibility !== 'hidden' ? r : null;
  };
  function update() {
    const play = document.querySelector('.play-home-companion');
    if (play && play.dataset.cueChat !== '1') {
      play.dataset.cueChat = '1';
      play.removeAttribute('href');
      play.setAttribute('role', 'button');
      play.setAttribute('aria-label', 'Cue Chat');
      play.tabIndex = 0;
      const playMark = crest.replace('width:27px;height:27px','width:clamp(34px,4.3vw,54px);height:clamp(34px,4.3vw,54px)').replace('-8px -4px/44px 44px','-0.41em -0.22em/2.22em 2.22em;font-size:clamp(25.2px,3.2vw,40px)').replace(' no-repeat',';background-repeat:no-repeat');
      // One centered logo-and-label lockup in the existing Play card.
      Object.assign(play.style, {display:'flex',alignItems:'center',justifyContent:'center',gap:'clamp(8px,1.5vw,18px)'});
      play.innerHTML = playMark + '<span style="font:500 clamp(30px,4.2vw,46px)/1.1 Georgia,serif">Cue Chat</span>';
      play.onclick = event => { event.preventDefault(); open(); };
      play.onkeydown = event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault(); play.click();
        }
      };
    }
    const classes = document.body.classList;
    const zen = classes.contains('zen-mode');
    const trainer = classes.contains('trainer-workspace');
    const oldWordmark = document.querySelector('#panel .btg-pool-title h1');
    wordmark.style.display = 'none';
    if (oldWordmark) oldWordmark.hidden = false;
    if (classes.contains('play-mode')) {
      // Play only uses its own home card. Never add a floating or footer shortcut.
      button.remove();
      return;
    }
    if (classes.contains('app-experience-host') || (!zen && !trainer)) {
      button.style.display = 'none';
      return;
    }
    if (zen) {
      const menu = document.getElementById('zenModeMenu');
      if (!menu) { button.style.display = 'none'; return; }
      if (button.parentNode !== menu) menu.append(button);
      const minimize = menu.querySelector('.experience-minimize');
      if (minimize && button.nextElementSibling !== minimize) menu.insertBefore(button,minimize);
      label.hidden = true;
      Object.assign(button.style, {
        display:'grid', placeItems:'center', position:'static', width:'48px', height:'48px',
        borderRadius:'50%', background:'#181b20', borderColor:'#c5a88055', padding:'0'
      });
      return;
    }
    if (button.parentNode !== document.body) document.body.append(button);
    Object.assign(button.style,{position:'fixed',bottom:'auto',height:'44px',borderRadius:'14px'});
    label.hidden = false;
    const bar = document.getElementById('workspaceTools');
    if (bar) window.installCueTrainerPicker?.(bar);
    const panel = box(document.getElementById('panel'));
    const display = box(document.getElementById('appDisplayControl'));
    const close = box(document.getElementById('appCloseControl'));
    const barBox = box(bar);
    if (!barBox) { button.style.display = 'none'; return; }
    const top = Math.max(0, barBox.top + (barBox.height - 44) / 2);
    const topRow = r => r && r.top < top + 44 && r.bottom > top;
    const leftBoxes = [...bar.children].filter(e => e.id !== 'workspaceTopActions').map(box).filter(topRow);
    const rightBoxes = [box(document.getElementById('workspaceTopActions')), display, close].filter(topRow);
    const min = Math.max(8, ...leftBoxes.map(r => r.right + 8));
    const max = Math.min(innerWidth - 8, ...rightBoxes.map(r => r.left - 8), panel && panel.left > innerWidth / 2 ? panel.left - 8 : innerWidth);
    const stage = box(document.getElementById('stageWrap'));
    let low = min, high = max;
    if (stage) {
      const edge = panel && panel.left > stage.left && panel.left < stage.right ? panel.left : stage.right;
      const center = (stage.left + edge) / 2;
      const fontSize = Math.max(16,Math.min(29,innerWidth*.0275));
      const titleWidth = Math.round(fontSize*8.15), left = center - titleWidth / 2;
      if (left >= min && left+titleWidth <= max) {
        Object.assign(wordmark.style, {display:'block', width:titleWidth+'px', left:left+'px', top:top+'px'});
        if (oldWordmark) oldWordmark.hidden = true;
        low = Math.max(min, left + titleWidth + 8);
        if (max - low < 44 && left - 8 - min >= 44) { low = min; high = left - 8; }
      }
    }
    if (high - low < 44) { button.style.display = 'none'; return; }
    const compact = high - low < 111;
    label.hidden = compact;
    const width = compact ? 44 : 111;
    const preferred = high === max ? high - width - Math.min(48,innerWidth*.033) : high-width;
    Object.assign(button.style, {
      display:'inline-flex', width:width+'px', top:top+'px', right:'auto',
      left:Math.max(low, Math.min(high - width, preferred))+'px',
      background:'#152f3f', borderColor:'#658293', padding:'0'
    });
  }
  let queued = false;
  function queue() {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(() => { queued = false; update(); });
  }
  const observer = new MutationObserver(queue);
  observer.observe(document.body, {childList:true, subtree:true, attributes:true, attributeFilter:['class','open']});
  window.addEventListener('resize', queue);
  document.addEventListener('billiards:display-change', queue);
  update();
})();

 /* END_SHARED_ENTRY */
 }else if(document.body.classList.contains('trainer-workspace')){
  const install=()=>window.installCueTrainerPicker(document.getElementById('workspaceTools'));
  install();
  window.addEventListener('resize',install);
 }
})();
