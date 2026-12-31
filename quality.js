/* Motor TXT Universal — refinamiento visual y panel de calidad. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const engine = window.MotorIdiomasTXT;
  const grid = document.querySelector('.grid');
  if (!engine || !$('input') || !$('output') || !grid) return;

  const style = document.createElement('style');
  style.textContent = `
    /* Ajustes globales: refuerzan lectura, consistencia y uso táctil sin cambiar el motor. */
    html{scroll-padding-top:18px}
    body{line-height:1.5}
    .wrapper{max-width:1240px;padding-top:26px}
    .header{margin-bottom:34px}
    .brand{gap:13px}
    .logo{box-shadow:0 7px 22px #57d6ff25}
    .header-docs{padding:8px 10px;border-radius:8px}
    .header-docs:focus-visible{outline:2px solid var(--brand);outline-offset:2px}
    .badge{white-space:nowrap}
    h1{max-width:860px}
    .lead{font-size:1.03rem}
    .grid{grid-template-columns:minmax(290px,350px) minmax(0,1fr);gap:22px}
    .panel{box-shadow:0 12px 34px #00000024}
    .panel h2{line-height:1.3}
    button{min-height:42px}
    button:focus-visible,select:focus-visible,textarea:focus-visible,input:focus-visible,.drop:focus-visible{outline:3px solid #72dcff;outline-offset:3px}
    button:not(:disabled):active{transform:translateY(1px)}
    .drop{min-height:158px;justify-content:center}
    .drop small{max-width:30ch}
    .profile{min-height:124px}
    .stat span{line-height:1.35}
    .note code{color:#aee9ff}
    .form-row{gap:9px}
    .form-row select{min-height:43px}
    textarea{min-height:190px}
    #output{border-color:#315c78}
    .actions button{min-height:44px}
    .detect{overflow-wrap:anywhere}
    details[open] summary{color:var(--brand)}
    .table-wrap{scrollbar-color:#405d7e #0c192c}
    .footer a{text-underline-offset:3px}
    ::selection{background:#2a789d;color:#fff}
    .quality-panel{margin-top:20px}
    .quality-panel p{line-height:1.55}
    .quality-grid{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);gap:18px}
    .quality-block{border:1px solid var(--line);border-radius:14px;padding:19px;background:linear-gradient(150deg,#102039,#0b192c);min-width:0}
    .quality-block h3{margin:0 0 9px;font-size:1.03rem}
    .quality-block p{margin:0 0 10px;color:var(--muted);font-size:.83rem}
    .quality-meter{width:100%;height:13px;background:#253955;border-radius:20px;overflow:hidden;margin:10px 0}
    .quality-meter span{height:100%;display:block;width:0;background:linear-gradient(90deg,#4fa4e7,#58e5b6);transition:width .24s ease}
    .quality-score{font-size:clamp(2rem,4vw,2.6rem);font-weight:820;letter-spacing:-.04em;margin:4px 0}
    .quality-detail{font-size:.83rem;color:var(--muted);min-height:26px}
    .quality-unknown{display:flex;gap:7px;flex-wrap:wrap;margin:12px 0;max-height:190px;overflow:auto}
    .quality-unknown button{border:1px solid #425c77;padding:7px 10px;min-width:0;font-size:.8rem;overflow-wrap:anywhere}
    .quality-form{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:11px}
    .quality-form label{font-size:.8rem;display:block;margin-bottom:6px}
    .quality-form input{display:block;width:100%;min-width:0;min-height:42px;padding:10px;border:1px solid #496080;border-radius:9px;background:#091529;color:var(--txt);font:inherit}
    .quality-actions{display:flex;gap:9px;flex-wrap:wrap;margin-top:13px}
    .quality-actions button{flex:1 1 155px}
    #qualityMessage{color:var(--muted);font-size:.81rem;white-space:pre-wrap;overflow-wrap:anywhere;min-height:22px}
    @media(max-width:900px){.grid{grid-template-columns:1fr}.grid>.panel:first-child{order:0}.grid>.panel:last-child{order:1}}
    @media(max-width:760px){.quality-grid{grid-template-columns:1fr}.wrapper{padding-top:19px}.header{margin-bottom:25px}}
    @media(max-width:490px){.wrapper{padding:14px 12px 30px}.header{gap:9px}.badge{white-space:normal}.panel{padding:17px}.drop{min-height:142px}textarea{min-height:155px}.quality-block{padding:15px}.quality-form{grid-template-columns:1fr}.actions button{min-height:43px}}
    @media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;transition:none!important;animation:none!important}}
  `;
  document.head.append(style);

  const panel = document.createElement('section');
  panel.className = 'panel quality-panel';
  panel.setAttribute('aria-label', 'Calidad y ampliación del idioma');
  panel.innerHTML = `
    <div class="topline"><h2>3. Revisar y mejorar el idioma</h2><span class="step">COBERTURA</span></div>
    <div class="quality-grid">
      <div class="quality-block">
        <h3>¿Cuánto texto puede traducir?</h3>
        <p>Estimación de los caracteres cubiertos por las equivalencias de tu TXT.</p>
        <div class="quality-score" id="qualityPercent">—</div>
        <div class="quality-meter" role="progressbar" aria-label="Cobertura de traducción" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="qualityMeter"><span id="qualityFill"></span></div>
        <div class="quality-detail" id="qualityDetail" role="status" aria-live="polite">Carga un idioma y escribe un mensaje.</div>
        <div class="quality-actions"><button type="button" id="qualityReport" disabled>Descargar informe TXT</button></div>
      </div>
      <div class="quality-block">
        <h3>Completar equivalencias</h3>
        <p>Elige una palabra pendiente o escribe una equivalencia. Después puedes exportar el TXT actualizado.</p>
        <div class="quality-unknown" id="qualityUnknown"></div>
        <div class="quality-form">
          <div><label for="newWord">Texto original</label><input id="newWord" placeholder="Palabra o frase" autocomplete="off" maxlength="160"></div>
          <div><label for="newMeaning">Equivalencia</label><input id="newMeaning" placeholder="Traducción" autocomplete="off" maxlength="160"></div>
        </div>
        <div class="quality-actions"><button class="primary" type="button" id="addRule">Añadir equivalencia</button></div>
        <p id="qualityMessage" role="status" aria-live="polite"></p>
      </div>
    </div>
  `;
  grid.insertAdjacentElement('afterend', panel);

  function getProfile() {
    try { return typeof activeProfile !== 'undefined' ? activeProfile : null; } catch (_) { return null; }
  }
  function profileAsTXT(p) {
    if (!p) return 'ORIGEN: Idioma de origen\nIDIOMA: Idioma personalizado\n\n[DICCIONARIO]\n';
    const lines = ['ORIGEN: ' + p.sourceLanguage, 'IDIOMA: ' + p.name, '', '[ALFABETO]'];
    for (const v of p.alphabet) lines.push(v.from + ' = ' + v.to);
    lines.push('', '[DICCIONARIO]');
    for (const v of p.words) lines.push(v.from + ' = ' + v.to);
    return lines.join('\n') + '\n';
  }
  let latest = null, timer = null;
  function draw() {
    const profile = getProfile(), text = $('input').value;
    const percent = $('qualityPercent'), detail = $('qualityDetail');
    const unknown = $('qualityUnknown'), report = $('qualityReport');
    unknown.replaceChildren(); report.disabled = true; latest = null;
    if (!profile || !text.trim()) {
      percent.textContent = '—';
      detail.textContent = profile ? 'Escribe texto para conocer la cobertura.' : 'Carga un idioma y escribe un mensaje.';
      $('qualityFill').style.width = '0%'; $('qualityMeter').setAttribute('aria-valuenow', '0');
      return;
    }
    try {
      const result = engine.translate(text, profile, $('direction').value);
      if (!result.direction) {
        percent.textContent = '—'; detail.textContent = result.warning;
        $('qualityFill').style.width = '0%'; $('qualityMeter').setAttribute('aria-valuenow', '0');
        return;
      }
      latest = {result, source:text, profile:profile.name}; report.disabled = false;
      const stats = result.stats || {}, pct = stats.coverage ?? 0;
      percent.textContent = pct + ' %';
      $('qualityFill').style.width = pct + '%';
      $('qualityMeter').setAttribute('aria-valuenow', String(pct));
      detail.textContent = result.matches + ' coincidencias · ' + (stats.matchedCharacters ?? 0) + ' de ' + (stats.totalCharacters ?? 0) + ' caracteres cubiertos.';
      for (const word of stats.untranslatedWords || []) {
        const button = document.createElement('button');
        button.type = 'button'; button.title = 'Preparar equivalencia para ' + word; button.textContent = word;
        button.addEventListener('click', () => {$('newWord').value = word; $('newMeaning').focus();});
        unknown.append(button);
      }
      if (!unknown.children.length) {
        const msg = document.createElement('span');
        msg.textContent = 'No se detectaron palabras pendientes.';
        msg.style.color = 'var(--muted)'; msg.style.fontSize = '.84rem'; unknown.append(msg);
      }
    } catch (error) {
      percent.textContent = '—'; detail.textContent = 'No se pudo analizar: ' + error.message;
    }
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(draw, 140); }
  $('input').addEventListener('input', schedule);
  $('direction').addEventListener('change', schedule);
  document.addEventListener('motor:profile-changed', draw);
  $('newWord').addEventListener('keydown', e => {if (e.key === 'Enter') $('newMeaning').focus();});
  $('newMeaning').addEventListener('keydown', e => {if (e.key === 'Enter') $('addRule').click();});
  $('addRule').addEventListener('click', () => {
    const from = $('newWord').value.trim(), to = $('newMeaning').value.trim(), message = $('qualityMessage');
    if (!from || !to) {message.textContent = 'Escribe el texto original y su equivalencia.'; return;}
    if (/[\r\n=|]/u.test(from) || /[\r\n=|]/u.test(to)) {message.textContent = 'No uses saltos de línea, = ni | en esta equivalencia.'; return;}
    const editor = $('profileEditor');
    if (!editor) {message.textContent = 'No se encontró el editor del idioma.'; return;}
    const base = editor.value.trim() ? editor.value : profileAsTXT(getProfile());
    const proposed = base + '\n[DICCIONARIO]\n' + from + ' = ' + to + '\n';
    try {
      const current = engine.parseProfile(base, 'editor.txt');
      const parsed = engine.parseProfile(proposed, 'editor.txt');
      if (parsed.entries <= current.entries) {message.textContent = 'Esa equivalencia ya existe o entra en conflicto con otra.'; return;}
      editor.value = proposed;
      installProfile(proposed, 'editor.txt');
      $('newWord').value = ''; $('newMeaning').value = '';
      message.textContent = 'Añadida al perfil. Expórtalo o guárdalo en la biblioteca para conservar el cambio.';
      document.dispatchEvent(new Event('motor:profile-changed'));
    } catch (error) {
      try {
        if (!getProfile() && !editor.value.trim()) {
          const txt = profileAsTXT(null) + from + ' = ' + to + '\n';
          engine.parseProfile(txt, 'editor.txt'); editor.value = txt; installProfile(txt, 'editor.txt');
          message.textContent = 'Idioma nuevo activado. Ponle nombre en el editor y expórtalo para conservarlo.';
          document.dispatchEvent(new Event('motor:profile-changed')); return;
        }
      } catch (_) {}
      message.textContent = 'No se añadió: ' + error.message;
    }
  });
  $('qualityReport').addEventListener('click', () => {
    if (!latest) return;
    const {result, profile, source} = latest, stats = result.stats;
    const txt = [
      'Diagnóstico de traducción — Motor TXT Universal 3.0',
      'Perfil: ' + profile,
      'Dirección: ' + (result.direction === 'encode' ? 'Origen → Destino' : 'Destino → Origen'),
      'Coincidencias: ' + result.matches,
      'Cobertura aproximada: ' + stats.coverage + '%',
      'Caracteres cubiertos: ' + stats.matchedCharacters + ' / ' + stats.totalCharacters,
      'Palabras pendientes: ' + (stats.untranslatedWords.join(', ') || 'ninguna'),
      '', 'ENTRADA', source, '', 'SALIDA', result.output, ''
    ].join('\n');
    const blob = new Blob(['\uFEFF' + txt], {type:'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = 'diagnostico_traduccion.txt';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  });
  draw();
})();
