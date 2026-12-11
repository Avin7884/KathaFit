type FitVisualProps = { chest?: number; waist?: number; fit?: number };

export function FitVisual({ chest = 92, waist = 76, fit = 94 }: Readonly<FitVisualProps>) {
  return (
    <div className="fit-visual" aria-label={`Fit prediction: ${fit}% confidence, chest ${chest} centimetres and waist ${waist} centimetres`}>
      <div className="fit-score"><span>{fit}</span><small>% fit confidence</small></div>
      <div className="measurement-lines">
        <div><span>Chest</span><div className="measure-track"><i style={{ width: `${Math.min(chest, 100)}%` }} /></div><b>{chest} cm</b></div>
        <div><span>Waist</span><div className="measure-track"><i style={{ width: `${Math.min(waist, 100)}%` }} /></div><b>{waist} cm</b></div>
      </div>
    </div>
  );
}
