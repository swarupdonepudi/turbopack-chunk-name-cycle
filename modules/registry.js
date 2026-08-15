// Shared registry: statically imported by every page (lands in the shared
// client chunk group), dynamically dispatches to 40 entries that form a
// mutual dynamic-import ring.
export async function load(k) {
  switch (k % 40) {
    case 0: { const m = await import('./m0'); return m.run_0(); }
    case 1: { const m = await import('./m1'); return m.run_1(); }
    case 2: { const m = await import('./m2'); return m.run_2(); }
    case 3: { const m = await import('./m3'); return m.run_3(); }
    case 4: { const m = await import('./m4'); return m.run_4(); }
    case 5: { const m = await import('./m5'); return m.run_5(); }
    case 6: { const m = await import('./m6'); return m.run_6(); }
    case 7: { const m = await import('./m7'); return m.run_7(); }
    case 8: { const m = await import('./m8'); return m.run_8(); }
    case 9: { const m = await import('./m9'); return m.run_9(); }
    case 10: { const m = await import('./m10'); return m.run_10(); }
    case 11: { const m = await import('./m11'); return m.run_11(); }
    case 12: { const m = await import('./m12'); return m.run_12(); }
    case 13: { const m = await import('./m13'); return m.run_13(); }
    case 14: { const m = await import('./m14'); return m.run_14(); }
    case 15: { const m = await import('./m15'); return m.run_15(); }
    case 16: { const m = await import('./m16'); return m.run_16(); }
    case 17: { const m = await import('./m17'); return m.run_17(); }
    case 18: { const m = await import('./m18'); return m.run_18(); }
    case 19: { const m = await import('./m19'); return m.run_19(); }
    case 20: { const m = await import('./m20'); return m.run_20(); }
    case 21: { const m = await import('./m21'); return m.run_21(); }
    case 22: { const m = await import('./m22'); return m.run_22(); }
    case 23: { const m = await import('./m23'); return m.run_23(); }
    case 24: { const m = await import('./m24'); return m.run_24(); }
    case 25: { const m = await import('./m25'); return m.run_25(); }
    case 26: { const m = await import('./m26'); return m.run_26(); }
    case 27: { const m = await import('./m27'); return m.run_27(); }
    case 28: { const m = await import('./m28'); return m.run_28(); }
    case 29: { const m = await import('./m29'); return m.run_29(); }
    case 30: { const m = await import('./m30'); return m.run_30(); }
    case 31: { const m = await import('./m31'); return m.run_31(); }
    case 32: { const m = await import('./m32'); return m.run_32(); }
    case 33: { const m = await import('./m33'); return m.run_33(); }
    case 34: { const m = await import('./m34'); return m.run_34(); }
    case 35: { const m = await import('./m35'); return m.run_35(); }
    case 36: { const m = await import('./m36'); return m.run_36(); }
    case 37: { const m = await import('./m37'); return m.run_37(); }
    case 38: { const m = await import('./m38'); return m.run_38(); }
    case 39: { const m = await import('./m39'); return m.run_39(); }
    default:
      return 'none';
  }
}
