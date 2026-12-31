/* Motor TXT Universal — generador de fuente local desde el alfabeto activo. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const engine = window.MotorIdiomasTXT;
  if (!engine || !document.querySelector('.quality-panel')) return;

  const style = document.createElement('style');
  style.textContent = `
    .font-panel{margin-top:20px}
    .font-layout{display:grid;grid-template-columns:minmax(0,1fr) minmax(280px,.9fr);gap:16px}
    .font-card{border:1px solid var(--line);border-radius:14px;padding:18px;background:linear-gradient(150deg,#102039,#0b192c);min-width:0}
    .font-card h3{margin:0 0 7px;font-size:1rem}
    .font-card p{margin:0 0 12px;color:var(--muted);font-size:.83rem;line-height:1.5}
    .font-controls{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}
    .font-controls>*{flex:1 1 140px;min-width:0}
    .font-card input,.font-card select,.font-card textarea{width:100%;min-width:0;background:#091529;color:var(--txt);border:1px solid #496080;border-radius:9px;padding:10px;font:inherit}
    .font-card textarea{min-height:78px;resize:vertical}
    .font-card label{font-size:.8rem;font-weight:700;display:block;margin:10px 0 5px}
    .font-editor-wrap{display:grid;grid-template-columns:minmax(0,256px) minmax(0,1fr);gap:14px;align-items:start}
    #fontCanvas{width:100%;max-width:256px;aspect-ratio:1;image-rendering:pixelated;border:1px solid #57718d;border-radius:9px;background-color:#f5f7fb;background-image:linear-gradient(#cbd5e1 1px,transparent 1px),linear-gradient(90deg,#cbd5e1 1px,transparent 1px);background-size:8px 8px;touch-action:none;cursor:crosshair}
    .font-preview{font-size:1.5rem;line-height:1.5;overflow-wrap:anywhere;min-height:65px;padding:12px;background:#091529;border:1px solid #344e70;border-radius:10px}
    .font-status{min-height:22px;font-size:.82rem;color:var(--muted);white-space:pre-wrap;overflow-wrap:anywhere}
    .font-status.error{color:#ffb29e}
    @media(max-width:800px){.font-layout{grid-template-columns:1fr}}
    @media(max-width:560px){.font-editor-wrap{grid-template-columns:1fr}#fontCanvas{max-width:100%}.font-card{padding:15px}}
  `;
  document.head.append(style);

  const panel = document.createElement('section');
  panel.className = 'panel font-panel';
  panel.setAttribute('aria-label', 'Generador de fuente del idioma');
  panel.innerHTML = `
    <div class="topline"><h2>4. Crear una fuente del idioma</h2><span class="step">TTF / OTF</span></div>
    <div class="font-layout">
      <div class="font-card">
        <h3>Preparar desde el alfabeto</h3>
        <p>Sube directamente un TXT con [ALFABETO], o genera la fuente desde el perfil que ya cargaste. La conversión ocurre en este dispositivo.</p>
        <input id="fontProfileFile" type="file" accept=".txt,text/plain" hidden>
        <div class="font-controls"><button type="button" id="fontUploadConvert" class="primary">Subir TXT y convertir</button></div>
        <label for="fontName">Nombre de la fuente</label>
        <input id="fontName" maxlength="40" value="IdiomaPersonalizado" autocomplete="off">
        <div class="font-controls">
          <button type="button" id="fontBuild" class="primary">Generar glifos</button>
          <button type="button" id="fontExport" disabled>Descargar fuente .otf</button>
        </div>
        <label for="fontGlyph">Letra que quieres editar</label>
        <select id="fontGlyph" disabled><option value="">Genera los glifos primero</option></select>
        <div class="font-editor-wrap">
          <canvas id="fontCanvas" width="32" height="32" aria-label="Editor de glifo de 32 por 32 píxeles"></canvas>
          <div>
            <p>Dibuja con el dedo o el mouse. El glifo se asigna a la letra original seleccionada.</p>
            <div class="font-controls">
              <button type="button" id="fontClear" disabled>Borrar glifo</button>
              <button type="button" id="fontAutoOne" disabled>Restaurar automático</button>
            </div>
          </div>
        </div>
        <p id="fontStatus" class="font-status" role="status" aria-live="polite">Carga un perfil con una sección [ALFABETO].</p>
      </div>
      <div class="font-card">
        <h3>Probar cómo se ve</h3>
        <p>Escribe letras del lado de origen. La vista previa usa la fuente que acabas de generar.</p>
        <label for="fontPreviewText">Texto de prueba</label>
        <textarea id="fontPreviewText" placeholder="Escribe una palabra o frase..."></textarea>
        <div id="fontPreview" class="font-preview">La vista previa aparecerá aquí.</div>
      </div>
    </div>
  `;
  document.querySelector('.quality-panel').insertAdjacentElement('afterend', panel);

  const canvas = $('fontCanvas'), ctx = canvas.getContext('2d', {willReadFrequently:true});
  const map = new Map();
  let fontModule = null, generatedFont = null, currentKey = '', drawing = false, autoDownloadAfterBuild = false;
  const setStatus = (text, error=false) => {
    $('fontStatus').textContent = text;
    $('fontStatus').classList.toggle('error', error);
  };
  function active() {
    try { return typeof activeProfile !== 'undefined' ? activeProfile : null; } catch (_) { return null; }
  }
  const dependencyURL = 'https://cdn.jsdelivr.net/npm/opentype.js@2.0.2/dist/opentype.module.js';
  async function openType() {
    if (fontModule) return fontModule;
    const cacheName = 'motor-txt-font-library-v1';
    let response;
    try {
      const cache = await caches.open(cacheName);
      response = await cache.match(dependencyURL);
      if (!response) {
        response = await fetch(dependencyURL, {mode:'cors',cache:'force-cache'});
        if (!response.ok) throw new Error('No se pudo descargar el generador de fuentes.');
        await cache.put(dependencyURL, response.clone());
      }
    } catch (error) {
      if (error.message && error.message.includes('No se pudo descargar')) throw error;
      response = await fetch(dependencyURL, {mode:'cors',cache:'force-cache'});
      if (!response.ok) throw new Error('No se pudo cargar la librería de fuentes.');
    }
    const blobURL = URL.createObjectURL(await response.blob());
    try { fontModule = await import(blobURL); }
    finally { setTimeout(() => URL.revokeObjectURL(blobURL), 10000); }
    return fontModule;
  }
  function drawAuto(symbol) {
    ctx.clearRect(0,0,32,32);
    ctx.fillStyle = '#000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const count = [...symbol].length;
    ctx.font = '700 ' + Math.max(12, Math.floor(27 / Math.sqrt(Math.max(1,count)))) + 'px system-ui, sans-serif';
    ctx.fillText(symbol,16,16,29);
  }
  function snapshot() {
    const image = ctx.getImageData(0,0,32,32);
    return new Uint8ClampedArray(image.data);
  }
  function restore(data) {
    const image = ctx.createImageData(32,32);
    image.data.set(data);
    ctx.putImageData(image,0,0);
  }
  function selectGlyph(key) {
    currentKey = key;
    if (!key || !map.has(key)) return;
    restore(map.get(key).pixels);
  }
  function makePath(pixels, Path) {
    const path = new Path(), unit = 900/32, inset = 40;
    for (let y=0; y<32; y++) {
      let x=0;
      while (x<32) {
        while (x<32 && pixels[(y*32+x)*4+3] < 100) x++;
        const start=x;
        while (x<32 && pixels[(y*32+x)*4+3] >= 100) x++;
        if (start===x) continue;
        const x1=inset+start*unit, x2=inset+x*unit;
        const y1=760-y*unit, y2=760-(y+1)*unit;
        path.moveTo(x1,y1);path.lineTo(x2,y1);path.lineTo(x2,y2);path.lineTo(x1,y2);path.close();
      }
    }
    return path;
  }
  function renderPreview() {
    const preview=$('fontPreview');
    preview.textContent=$('fontPreviewText').value || 'La vista previa aparecerá aquí.';
    preview.style.fontFamily=generatedFont ? '"' + generatedFont + '", system-ui, sans-serif' : 'inherit';
  }
  function updateProfile() {
    const profile=active();
    if (!profile) {setStatus('Carga primero un perfil de idioma.',true);return;}
    const pairs=(profile.alphabet||[]).filter(p=>[...p.from].length===1);
    if (!pairs.length) {setStatus('Este perfil no tiene letras en [ALFABETO]. Los diccionarios de palabras y frases no forman glifos.',true);return;}
    map.clear();
    for (const pair of pairs) {
      const key=pair.from.normalize('NFC');
      if (map.has(key)) continue;
      drawAuto(pair.to);
      map.set(key,{symbol:pair.to,pixels:snapshot()});
    }
    const select=$('fontGlyph');
    select.replaceChildren();
    for (const [key, value] of map) select.add(new Option(key+'  →  '+value.symbol,key));
    select.disabled=$('fontClear').disabled=$('fontAutoOne').disabled=false;
    select.value=map.keys().next().value;
    selectGlyph(select.value);
    $('fontExport').disabled=true;
    generatedFont=null;
    setStatus(map.size+' glifos automáticos listos. Puedes editar cualquiera y generar la fuente.');
  }
  function pointerCell(event) {
    const box=canvas.getBoundingClientRect();
    return [Math.min(31,Math.max(0,Math.floor((event.clientX-box.left)*32/box.width))),
            Math.min(31,Math.max(0,Math.floor((event.clientY-box.top)*32/box.height)))];
  }
  function paint(event) {
    const [x,y]=pointerCell(event);
    ctx.fillStyle='#000';ctx.fillRect(x,y,1,1);
    map.get(currentKey).pixels=snapshot();
  }
  canvas.addEventListener('pointerdown',event=>{if(!currentKey)return;drawing=true;canvas.setPointerCapture(event.pointerId);paint(event);});
  canvas.addEventListener('pointermove',event=>{if(drawing)paint(event);});
  canvas.addEventListener('pointerup',()=>{drawing=false;});
  canvas.addEventListener('pointercancel',()=>{drawing=false;});
  $('fontGlyph').addEventListener('change',event=>selectGlyph(event.target.value));
  $('fontClear').addEventListener('click',()=>{ctx.clearRect(0,0,32,32);map.get(currentKey).pixels=snapshot();});
  $('fontAutoOne').addEventListener('click',()=>{const item=map.get(currentKey);drawAuto(item.symbol);item.pixels=snapshot();});
  $('fontPreviewText').addEventListener('input',renderPreview);
  $('fontBuild').addEventListener('click',async()=>{
    try {
      if (!map.size) updateProfile();
      if (!map.size) return;
      setStatus('Preparando el generador de fuentes…');
      const lib=await openType();
      const glyphs=[new lib.Glyph({name:'.notdef',unicode:0,advanceWidth:1000,path:new lib.Path()})];
      for (const [key,item] of map) {
        glyphs.push(new lib.Glyph({name:'u'+key.codePointAt(0).toString(16),unicode:key.codePointAt(0),
          advanceWidth:1000,path:makePath(item.pixels,lib.Path)}));
        const upper=key.toLocaleUpperCase();
        if ([...upper].length===1 && upper!==key && !map.has(upper)) {
          glyphs.push(new lib.Glyph({name:'u'+upper.codePointAt(0).toString(16),unicode:upper.codePointAt(0),
            advanceWidth:1000,path:makePath(item.pixels,lib.Path)}));
        }
      }
      const name=$('fontName').value.trim().replace(/[^\p{L}\p{N} _-]/gu,'').slice(0,40)||'IdiomaPersonalizado';
      const font=new lib.Font({familyName:name,styleName:'Regular',unitsPerEm:1000,ascender:800,descender:-200,glyphs});
      const buffer=font.toArrayBuffer();
      generatedFont=URL.createObjectURL(new Blob([buffer],{type:'font/otf'}));
      const face=new FontFace(name,'url('+generatedFont+')');
      await face.load();document.fonts.add(face);
      $('fontPreview').style.fontFamily='"'+name+'",system-ui,sans-serif';
      $('fontExport').disabled=false;
      const shouldDownload = autoDownloadAfterBuild;
      autoDownloadAfterBuild = false;
      setStatus('Fuente lista: '+glyphs.length+' glifos.'+(shouldDownload?' Descargando el archivo.':' La librería se guarda en la caché local después de cargarla una vez.'));
      if (shouldDownload) $('fontExport').click();
    } catch(error) {autoDownloadAfterBuild=false;setStatus('No se pudo crear la fuente: '+error.message,true);}
  });
  $('fontExport').addEventListener('click',()=>{
    if (!generatedFont) return;
    const a=document.createElement('a');
    a.href=generatedFont;a.download=($('fontName').value.trim().replace(/[^\p{L}\p{N}_-]/gu,'_')||'IdiomaPersonalizado')+'.otf';
    document.body.append(a);a.click();a.remove();
  });
  $('fontUploadConvert').addEventListener('click',()=> $('fontProfileFile').click());
  $('fontProfileFile').addEventListener('change',async event=>{
    const file=event.target.files&&event.target.files[0];
    event.target.value='';
    if(!file)return;
    if(file.size>2_000_000){setStatus('El TXT supera el máximo de 2 MB.',true);return;}
    try{
      const bytes=await file.arrayBuffer();
      let text;
      try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}
      catch(_){text=new TextDecoder('windows-1252').decode(bytes);}
      text=text.replace(/^\\uFEFF/u,'');
      const profile=engine.parseProfile(text,file.name);
      if(!profile.alphabet.length)throw new Error('El TXT necesita una sección [ALFABETO] con equivalencias de una letra.');
      installProfile(text,file.name);
      $('fontName').value=profile.name.replace(/[^\\p{L}\\p{N} _-]/gu,'').slice(0,40)||'IdiomaPersonalizado';
      autoDownloadAfterBuild=true;
      $('fontBuild').click();
    }catch(error){autoDownloadAfterBuild=false;setStatus('No se pudo convertir el TXT: '+error.message,true);}
  });
  document.addEventListener('motor:profile-changed',()=>{map.clear();generatedFont=null;$('fontExport').disabled=true;});
  $('fontBuild').addEventListener('click',()=>{if(!map.size)updateProfile();},{capture:true});
  renderPreview();
})();
