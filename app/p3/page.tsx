'use client';

import { useState } from 'react';
import { load } from '../../modules/registry';

export default function Page() {
  const [result, setResult] = useState('');
  const [k, setK] = useState(0);
  return (
    <main>
      <h1>p3</h1>
      <input value={k} onChange={(e) => setK(Number(e.target.value))} />
      <button onClick={async () => setResult(await load(k))}>run</button>
      <p>{result}</p>
    </main>
  );
}
