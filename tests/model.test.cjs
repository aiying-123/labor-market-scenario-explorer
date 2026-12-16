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

test('interpolation limits report actual and applied values on both sides, without changing calculations', () => {
  const {interpolationLimits} = require('../model.js');
  const v = input('substantial');
  for (const key of Object.keys(presets)) assert.deepEqual(interpolationLimits(input(key)),[]);
  assert.deepEqual(interpolationLimits({...v, capability:62, adoption:5, reemployment:36}), [
    {key:'capability',value:62,min:20,max:50,used:50,affectsGrowth:true},
    {key:'adoption',value:5,min:20,max:60,used:20,affectsGrowth:true},
    {key:'reemployment',value:36,min:3,max:13,used:13,affectsGrowth:false}
  ]);
  assert.deepEqual(interpolationLimits({...v, reinstatement:100}), [
    {key:'reinstatement',value:100,min:0,max:50,used:50,affectsGrowth:false}
  ]);
  assert.deepEqual(interpolationLimits({...v, momentum:100}), []);
  const a=calculate({...v,capability:50}).at2030, b=calculate({...v,capability:62}).at2030;
  assert.equal(a.gdp,b.gdp);
  assert.equal(a.unemp,b.unemp);
  assert.notEqual(a.taskShare,b.taskShare);
});
