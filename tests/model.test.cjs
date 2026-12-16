const {test} = require('node:test');
const assert = require('node:assert/strict');
const {presets,presetKeys,calculate} = require('../model.js');
const input = (key, momentum = 35) => ({...Object.fromEntries(presetKeys.map(k => [k,presets[key][k]])), momentum});
const sourceTable = {
  modest: [1.6,2.4,3.9,-0.5,59.4,0.4,1.1],
  substantial: [8.3,5.4,4.6,-3.9,56.1,-0.3,5.9],
  extreme: [32.4,15.4,11.9,-21.5,45.2,-11.5,33.6]
};
test('all 21 displayed/model metrics sourced from Table 3 agree', () => {
  for (const [name, expected] of Object.entries(sourceTable)) {
    const {at2030:o,presetName} = calculate(input(name));
    assert.equal(presetName,name);
    assert.deepEqual([o.gdp,o.growth,o.unemp,o.cogEmp,o.laborShare,o.cogWage,o.otherWage],expected);
  }
});
test('no near-preset discontinuity in either interpolated axis', () => {
  for (const name of Object.keys(presets)) {
    const v = input(name), reference = calculate(v).at2030;
    for (const key of presetKeys) for (const step of [-1e-7,1e-7]) {
      const actual = calculate({...v,[key]:v[key]+step});
      assert.equal(actual.presetName,null);
      for (const metric of Object.keys(reference)) assert.ok(Math.abs(actual.at2030[metric] - reference[metric]) < 1e-5, name + ':' + key + ':' + metric);
    }
  }
});
test('momentum affects 2036, not the source-matched 2030 outputs', () => {
  const a=calculate(input('substantial',0)), b=calculate(input('substantial',100));
  assert.deepEqual(a.at2030,b.at2030);
  assert.ok(b.at2036.gdp > a.at2036.gdp);
  assert.ok(b.at2036.laborShare < a.at2036.laborShare);
});
test('task arithmetic, missing parameter handling, and deterministic custom scenarios', () => {
  const v={...input('substantial'),adoption:50};
  const r=calculate(v);
  assert.equal(r.at2030.taskShare,15);
  assert.ok(Math.abs(r.at2030.netAuto-8.4375)<1e-10);
  assert.equal(r.isExact,false);
  assert.deepEqual(r,calculate(JSON.parse(JSON.stringify(v))));
  assert.throws(() => calculate({...v,adoption:NaN}),/adoption/);
});
