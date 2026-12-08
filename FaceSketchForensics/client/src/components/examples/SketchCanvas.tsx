import { SketchCanvas } from '../SketchCanvas'

export default function SketchCanvasExample() {
  return (
    <div className="h-[600px]">
      <SketchCanvas onClearCanvas={() => console.log('Canvas cleared')} />
    </div>
  )
}
