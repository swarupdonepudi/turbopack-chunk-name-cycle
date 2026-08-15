'use client';

import { useState } from 'react';

export default function Page() {
  const [result, setResult] = useState('');
  const [k, setK] = useState(0);
  return (
    <main>
      <input value={k} onChange={(e) => setK(Number(e.target.value))} />
      <button
        onClick={async () => {
          if (k === 0) { const m = await import('../modules/m0'); setResult(await m.run_0()); }
          if (k === 1) { const m = await import('../modules/m1'); setResult(await m.run_1()); }
          if (k === 2) { const m = await import('../modules/m2'); setResult(await m.run_2()); }
          if (k === 3) { const m = await import('../modules/m3'); setResult(await m.run_3()); }
          if (k === 4) { const m = await import('../modules/m4'); setResult(await m.run_4()); }
          if (k === 5) { const m = await import('../modules/m5'); setResult(await m.run_5()); }
          if (k === 6) { const m = await import('../modules/m6'); setResult(await m.run_6()); }
          if (k === 7) { const m = await import('../modules/m7'); setResult(await m.run_7()); }
          if (k === 8) { const m = await import('../modules/m8'); setResult(await m.run_8()); }
          if (k === 9) { const m = await import('../modules/m9'); setResult(await m.run_9()); }
          if (k === 10) { const m = await import('../modules/m10'); setResult(await m.run_10()); }
          if (k === 11) { const m = await import('../modules/m11'); setResult(await m.run_11()); }
          if (k === 12) { const m = await import('../modules/m12'); setResult(await m.run_12()); }
          if (k === 13) { const m = await import('../modules/m13'); setResult(await m.run_13()); }
          if (k === 14) { const m = await import('../modules/m14'); setResult(await m.run_14()); }
          if (k === 15) { const m = await import('../modules/m15'); setResult(await m.run_15()); }
          if (k === 16) { const m = await import('../modules/m16'); setResult(await m.run_16()); }
          if (k === 17) { const m = await import('../modules/m17'); setResult(await m.run_17()); }
          if (k === 18) { const m = await import('../modules/m18'); setResult(await m.run_18()); }
          if (k === 19) { const m = await import('../modules/m19'); setResult(await m.run_19()); }
          if (k === 20) { const m = await import('../modules/m20'); setResult(await m.run_20()); }
          if (k === 21) { const m = await import('../modules/m21'); setResult(await m.run_21()); }
          if (k === 22) { const m = await import('../modules/m22'); setResult(await m.run_22()); }
          if (k === 23) { const m = await import('../modules/m23'); setResult(await m.run_23()); }
          if (k === 24) { const m = await import('../modules/m24'); setResult(await m.run_24()); }
          if (k === 25) { const m = await import('../modules/m25'); setResult(await m.run_25()); }
          if (k === 26) { const m = await import('../modules/m26'); setResult(await m.run_26()); }
          if (k === 27) { const m = await import('../modules/m27'); setResult(await m.run_27()); }
          if (k === 28) { const m = await import('../modules/m28'); setResult(await m.run_28()); }
          if (k === 29) { const m = await import('../modules/m29'); setResult(await m.run_29()); }
          if (k === 30) { const m = await import('../modules/m30'); setResult(await m.run_30()); }
          if (k === 31) { const m = await import('../modules/m31'); setResult(await m.run_31()); }
          if (k === 32) { const m = await import('../modules/m32'); setResult(await m.run_32()); }
          if (k === 33) { const m = await import('../modules/m33'); setResult(await m.run_33()); }
          if (k === 34) { const m = await import('../modules/m34'); setResult(await m.run_34()); }
          if (k === 35) { const m = await import('../modules/m35'); setResult(await m.run_35()); }
          if (k === 36) { const m = await import('../modules/m36'); setResult(await m.run_36()); }
          if (k === 37) { const m = await import('../modules/m37'); setResult(await m.run_37()); }
          if (k === 38) { const m = await import('../modules/m38'); setResult(await m.run_38()); }
          if (k === 39) { const m = await import('../modules/m39'); setResult(await m.run_39()); }
        }}
      >
        run
      </button>
      <p>{result}</p>
    </main>
  );
}
