const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const resources = join(__dirname, '../luci-app-daede/htdocs/luci-static/resources/view/daede');
const source = readFileSync(join(resources, 'config.js'), 'utf8');

function page() {
  const calls = [];
  const E = (tag, attrs = {}, children = []) => ({ tag, attrs, children });
  const document = {
    styleSheets: [], body: {}, documentElement: { setAttribute() {} },
    addEventListener() {}, removeEventListener() {}
  };
  const member = { render: () => { calls.push('member'); return E('section'); } };
  const widgets = { renderTopBar: () => { calls.push('topbar'); return E('header'); } };
  const dae = { renderDaeWorkspace: () => { calls.push('workspace'); return Promise.resolve(E('main')); } };
  const api = new Function('uci', 'view', 'styles', 'widgets', 'daeView', 'daedView',
    'member', 'document', 'E', 'getComputedStyle', 'backend', source)(
      { get: () => '' }, { extend: x => x }, { CSS: '' }, widgets, dae,
      { renderDaedSettings: () => { calls.push('daed'); return E('main'); } },
      member, document, E, () => ({ backgroundColor: 'rgb(255,255,255)' }), { BACKENDS: { daed: { defaultListen: '' } } });
  return { calls, api };
}

test('cloud config and uncertain member state hide local workspace', async () => {
  for (const context of [
    { memberState: { mode: 'cloud', logged_in: true } },
    { memberState: { mode: 'cloud', logged_in: false } },
    { memberState: { mode: 'local' }, memberError: 'verification unavailable' }
  ]) {
    const s = page();
    await s.api.render({ name: 'dae', installed: { dae: true }, ...context });
    assert.deepEqual(s.calls, ['topbar', 'member']);
  }
});

test('local mode renders member card and upstream workspace together', async () => {
  const s = page();
  await s.api.render({ name: 'dae', installed: { dae: true }, memberState: { mode: 'local' } });
  assert.deepEqual(s.calls, ['topbar', 'member', 'workspace']);
});

test('daed retains its own settings and backend toolbar', async () => {
  const s = page();
  await s.api.render({ name: 'daed', installed: { daed: true } });
  assert.deepEqual(s.calls, ['topbar', 'daed']);
});

test('manual save, form save and conversion keep membership guards', () => {
  const dae = readFileSync(join(resources, 'dae.js'), 'utf8');
  const converter = readFileSync(join(resources, 'converter.js'), 'utf8');
  assert.match(dae, /member\.assertLocal\(\)\.then\(function\(\) \{ return fs\.write\(VALIDATE_PATH/);
  assert.match(dae, /member\.assertLocal\(\)\.then\(function\(\) \{ return m\.save/);
  assert.match(converter, /member\.assertLocal\(\)\.then\(function\(\) \{ return fs\.write\(SUB_STAGE/);
});
