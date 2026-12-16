/* Deterministic scenario model. See README for assumptions and evidence boundaries. */
((factory) => {
  const model = factory();
  if (typeof module === 'object' && module.exports) module.exports = model;
  else globalThis.ScenarioModel = model;
})(() => {
const presets = {
  modest: {
    label: '温和变化', capability: 20, adoption: 20, productivity: 35, automation: 50, reinstatement: 50, reemployment: 3,
    outputs: { gdp: 1.6, growth: 2.4, unemp: 3.9, cogEmp: -0.5, laborShare: 59.4, cogWage: 0.4, otherWage: 1.1 }
  },
  substantial: {
    label: '显著变化', capability: 30, adoption: 40, productivity: 57, automation: 75, reinstatement: 25, reemployment: 6,
    outputs: { gdp: 8.3, growth: 5.4, unemp: 4.6, cogEmp: -3.9, laborShare: 56.1, cogWage: -0.3, otherWage: 5.9 }
  },
  extreme: {
    label: '极端变化', capability: 50, adoption: 60, productivity: 123, automation: 90, reinstatement: 0, reemployment: 13,
    outputs: { gdp: 32.4, growth: 15.4, unemp: 11.9, cogEmp: -21.5, laborShare: 45.2, cogWage: -11.5, otherWage: 33.6 }
  }
};

const presetKeys = ['capability','adoption','productivity','automation','reinstatement','reemployment'];
const clamp = (x,a,b) => Math.max(a,Math.min(b,x));
const lerp = (a,b,t) => a + (b-a)*t;
const growthIndex = v => clamp(.36*clamp((v.capability-20)/30,0,1) + .34*clamp((v.adoption-20)/40,0,1) + .30*clamp((v.productivity-35)/88,0,1),0,1);
const disruptionIndex = v => clamp(.38*clamp((v.automation-50)/40,0,1) + .27*clamp((50-v.reinstatement)/50,0,1) + .35*clamp((v.reemployment-3)/10,0,1),0,1);
const laborIndex = v => clamp(.43*growthIndex(v) + .57*disruptionIndex(v),0,1);
function anchored(value, key, severity) {
  const m = presets.modest.outputs[key];
  const s = presets.substantial.outputs[key];
  const e = presets.extreme.outputs[key];
  const pivot = value;
  if (severity <= pivot) return lerp(m,s,clamp(severity/pivot,0,1));
  return lerp(s,e,clamp((severity-pivot)/(1-pivot),0,1));
}

function calculate(v) {
  for (const key of [...presetKeys, "momentum"]) {
    if (!Number.isFinite(v[key])) throw new TypeError("Expected a finite number: " + key);
  }
  const growthSeverity = growthIndex(v);
  const laborSeverity = laborIndex(v);
  const growthPivot = growthIndex(presets.substantial);
  const laborPivot = laborIndex(presets.substantial);
  const at2030 = {
    gdp: anchored(growthPivot,'gdp',growthSeverity),
    growth: anchored(growthPivot,'growth',growthSeverity),
    unemp: anchored(laborPivot,'unemp',laborSeverity),
    cogEmp: anchored(laborPivot,'cogEmp',laborSeverity),
    laborShare: anchored(laborPivot,'laborShare',laborSeverity),
    cogWage: anchored(laborPivot,'cogWage',laborSeverity),
    otherWage: anchored(laborPivot,'otherWage',laborSeverity),
    taskShare: v.capability*v.adoption/100,
    netAuto: v.capability*v.adoption*v.automation*(100-v.reinstatement)/1000000
  };

  const presetName = Object.keys(presets).find(name => presetKeys.every(k => v[k] === presets[name][k])) ?? null;
  if (presetName) Object.assign(at2030, presets[presetName].outputs);

  const ext = v.momentum/100;
  const carry = ext * 1.05;
  const at2036 = {
    gdp: at2030.gdp * (1 + 1.22*carry),
    growth: 2 + (at2030.growth-2) * (0.35 + .65*ext),
    unemp: 3.8 + (at2030.unemp-3.8) * (1 + .72*carry),
    cogEmp: at2030.cogEmp * (1 + .92*carry),
    laborShare: 60 - (60-at2030.laborShare) * (1 + .62*carry),
    cogWage: at2030.cogWage + (at2030.cogWage < 0 ? at2030.cogWage*.52*carry : at2030.cogWage*.30*carry),
    otherWage: at2030.otherWage * (1 + .82*carry),
    taskShare: Math.min(62.4,at2030.taskShare*(1+1.05*carry)),
    netAuto: Math.min(45,at2030.netAuto*(1+1.05*carry))
  };
  return { at2030, at2036, growthSeverity, laborSeverity, presetName, isExact: presetName !== null };
}

function interpolationLimits(v) {
  return presetKeys.flatMap(key => {
    const min = Math.min(presets.modest[key], presets.extreme[key]);
    const max = Math.max(presets.modest[key], presets.extreme[key]);
    const value = v[key];
    if (value >= min && value <= max) return [];
    if (!Number.isFinite(value)) return [];
    return [{
      key, value, min, max, used: value < min ? min : max,
      // The labor index uses both the growth and the disruption indices.
      affectsGrowth: ['capability','adoption','productivity'].includes(key)
    }];
  });
}

return {presets, presetKeys, calculate, interpolationLimits};
});
