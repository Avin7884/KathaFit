'use client';

import { useState } from 'react';
import { FitVisual } from './fit-visual';
import { useToast } from './toast-provider';

export function ProfileExplorer() {
  const [chest, setChest] = useState(92);
  const [waist, setWaist] = useState(76);
  const { showToast } = useToast();

  return (
    <div className="profile-workspace">
      <div className="measure-form">
        <p className="eyebrow">Your measurements</p>
        <h2>Fine-tune your fit profile.</h2>
        <label>Chest <output>{chest} cm</output><input max="120" min="76" onChange={(event) => setChest(Number(event.target.value))} type="range" value={chest} /></label>
        <label>Waist <output>{waist} cm</output><input max="110" min="60" onChange={(event) => setWaist(Number(event.target.value))} type="range" value={waist} /></label>
        <button className="button" onClick={() => showToast('Your fit profile has been saved for this prototype.')} type="button">Save profile</button>
      </div>
      <div className="fit-panel"><p>Size recommendation</p><h3>Most likely fit: M</h3><FitVisual chest={chest} fit={Math.min(98, 82 + Math.round((chest + waist) / 20))} waist={waist} /><small>Based on garment measurements—not body labels.</small></div>
    </div>
  );
}
